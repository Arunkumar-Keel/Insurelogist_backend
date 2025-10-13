import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { RpcException } from '@nestjs/microservices';
import { status } from '@grpc/grpc-js/build/src';
import { CreateInsurerCountryDto, UpdateInsurerCountryDto } from './dto/insurer-country.dto';
import { InsurerValidationService } from '@app/shared/validation';
import { buildQueryOptions } from '@app/shared/utils/query-utils';

@Injectable()
export class InsurerCountryService {
  constructor(private readonly prisma: PrismaService,
    private readonly insurerValidationService: InsurerValidationService,

  ) { }
  onModuleInit() {
  }
  // Create new country
  async createCountry(dto: CreateInsurerCountryDto) {
    try {
      await this.insurerValidationService.verifyInsurer(dto.iplInsurerId);
      await this.insurerValidationService.verifyCountry(dto.iplCountryId);

      return await this.prisma.insurerCountry.create({
        data: {
          iplInsurerId: dto.iplInsurerId,
          iplCountryId: dto.iplCountryId,
          insurerCountryId: dto.insurerCountryId,
          name: dto.name,
          code: dto.code,
          active: dto.active ?? true,
        },
      });
    } catch (err: any) {
      if (err.code === 'P2002') {
        throw new RpcException({
          code: status.ALREADY_EXISTS,
          message: `Country with this ${err.meta?.target?.join(', ')} already exists`,
        });
      }

      throw new RpcException({
        code: status.INTERNAL,
        message: err.message || 'Internal server error',
      });
    }
  }

  async getCountry(id: string) {
    const country = await this.prisma.insurerCountry.findUnique({
      where: { id },
    });
    if (!country) throw new NotFoundException(`Country Value with ID ${id} not found`);
    return country;
  }
  // List countries with pagination
  async listCountries(
  page: number ,
  limit: number ,
  filters: Record<string, any> = {},
  sortBy: string = "name",
  sortOrder: "asc" | "desc" = "asc",
  searchTerm?: string,
  dropdown: boolean = false
) {
  const parsedPage = page && page > 0 ? Number(page) : 0;
  const parsedLimit = limit && limit > 0 ? Number(limit) : 0;

  // Use buildQueryOptions function
  const { where, orderBy, take, skip, select } = buildQueryOptions({
    entityName: 'insurerCountry', 
    filters,
    sortBy,
    sortOrder,
    searchTerm,
    page: parsedPage,
    limit: parsedLimit,
    dropdown,
  });

  let items: any[];
  let total: number;

  if (dropdown) {
    // For dropdown mode
    items = await this.prisma.insurerCountry.findMany({
      where,
      orderBy,
      take,
      skip,
      select,
    });
    total = items.length;
  } else {
    // For paginated mode
    [items, total] = await this.prisma.$transaction([
      this.prisma.insurerCountry.findMany({
        where,
        orderBy,
        take,
        skip,
      }),
      this.prisma.insurerCountry.count({ where }),
    ]);
  }

  // Transform response if needed
  const responseItems = items.map((country) => {
    if (dropdown) return country;

    return {
      id: country.id,
      name: country.name,
      displayName: country.displayName,
      code: country.code,
      iplCountryId: country.iplCountryId,
      iplInsurerId: country.iplInsurerId,
      active: country.active,
      deleted: country.deleted,
      createdBy: country.createdBy,
      updatedBy: country.updatedBy,
      createdAt: country.createdAt,
      updatedAt: country.updatedAt,
    };
  });

  return {
    items: responseItems,
    total,
    currentPage: parsedPage,
    totalPages: Math.ceil(total / parsedLimit),
    limit: parsedLimit,
  };
}

  // Update country
  async updateCountry(id: string, dto: UpdateInsurerCountryDto) {
    const existing = await this.prisma.insurerCountry.findUnique({ where: { id } });
    if (!existing) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: `Country with ID ${id} not found`,
      });
    }

    // Check duplicate code
    if (dto.code && dto.code !== existing.code) {
      const duplicate = await this.prisma.insurerCountry.findFirst({
        where: { code: dto.code, deleted: false, NOT: { id } },
      });
      if (duplicate)
        throw new RpcException({
          code: status.ALREADY_EXISTS,
          message: `Country with code "${dto.code}" already exists`,
        });
    }

    // Check duplicate name
    if (dto.name && dto.name !== existing.name) {
      const duplicate = await this.prisma.insurerCountry.findFirst({
        where: { name: dto.name, deleted: false, NOT: { id } },
      });
      if (duplicate)
        throw new RpcException({
          code: status.ALREADY_EXISTS,
          message: `Country with name "${dto.name}" already exists`,
        });
    }

    return this.prisma.insurerCountry.update({
      where: { id },
      data: {
        name: dto.name ?? existing.name,
        code: dto.code ?? existing.code,
        active: dto.active ?? existing.active,
      },
    });
  }

  // Soft delete country
 async deleteCountry(ids: string[] | string) {
  const idArray = Array.isArray(ids) ? ids : [ids];
    const validIds = idArray.filter(id => id && id.trim() !== '');

  if (validIds.length === 0) {
    throw new RpcException({
      code: status.INVALID_ARGUMENT,
      message: 'No valid IDs provided for deletion',
    });
  }

  const existingCountries = await this.prisma.insurerCountry.findMany({
    where: {
      id: { in: validIds }, // Now this is definitely an array
      deleted: false
    },
  });

  const foundIds = existingCountries.map(country => country.id);
  const notFoundIds = validIds.filter(id => !foundIds.includes(id));

  if (notFoundIds.length > 0) {
    throw new RpcException({
      code: status.NOT_FOUND,
      message: `Countries with IDs ${notFoundIds.join(', ')} not found or already deleted`,
    });
  }

  // Soft delete all countries
  await this.prisma.insurerCountry.updateMany({
    where: {
      id: { in: foundIds }
    },
    data: {
      deleted: true,
      updatedAt: new Date()
    },
  });
}
}
