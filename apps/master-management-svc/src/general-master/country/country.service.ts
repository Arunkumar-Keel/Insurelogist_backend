import { Injectable } from '@nestjs/common';
import { CreateGeneralCountryDto, SearchGeneralCountryDto, UpdateGeneralCountryDto } from './dto/country.dto';
import { PrismaService } from '../../prisma/prisma.service';
import { RpcException } from '@nestjs/microservices';
import { status } from '@grpc/grpc-js';
import { generateIplId } from '@app/shared/utils/iplIdGenerator';
import { buildQueryOptions } from '@app/shared/utils/query-utils';

@Injectable()
export class CountryService {
  constructor(
    private readonly prisma: PrismaService
  ) { }

  async createGeneralCountry(dto: CreateGeneralCountryDto) {
    try {
      const iplCountryId = await generateIplId({
        prefixSource: dto.name,
        model: this.prisma.generalCountry,
        fieldName: 'iplCountryId',
      });

      const displayName = dto.code
        ? `${dto.name} - ${dto.code}`
        : dto.name;

      return await this.prisma.generalCountry.create({
        data: {
          iplCountryId,
          name: dto.name,
          code: dto.code,
          displayName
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
    const country = await this.prisma.generalCountry.findUnique({
      where: { id, deleted: false },
    });

    if (!country) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: `Country with ID ${id} not found`,
      });
    }

    return country;
  }
  async getCountryIplId(iplCountryId: string) {
    console.log(iplCountryId, "iplCountryId")
    const country = await this.prisma.generalCountry.findFirst({
      where: { iplCountryId }
    });
    if (!country) throw new RpcException(`Country with IPL ID ${iplCountryId} not found`);
    return country;
  }
  async listCountry(
    page: number = 1,
    limit: number = 10,
    filters: Record<string, any> = {},
    sortBy: string = "createdAt",
    sortOrder: "asc" | "desc" = "desc",
    searchTerm?: string,
    dropdown: boolean = false
  ) {
    const { where, orderBy, take, skip, select } = buildQueryOptions({
      entityName: "country",
      filters,
      searchTerm,
      sortBy,
      sortOrder,
      page,
      limit,
      dropdown,
    });

    const [items, total] = await Promise.all([
      this.prisma.generalCountry.findMany({ where, orderBy, skip, take, select }),
      this.prisma.generalCountry.count({ where }),
    ]);

    const totalPages = take ? Math.ceil(total / take) : 1;

    return {
      items,
      total,
      currentPage: page,
      totalPages,
      limit: take,
      dropdown,
    };
  }





  async updateCountry(id: string, dto: UpdateGeneralCountryDto) {
    try {
      const existing = await this.prisma.generalCountry.findUnique({
        where: { id, deleted: false },
      });

      if (!existing) {
        throw new RpcException({
          code: status.NOT_FOUND,
          message: `Country with ID ${id} not found`,
        });
      }

      // Check for duplicate code
      if (dto.code && dto.code !== existing.code) {
        const duplicate = await this.prisma.generalCountry.findFirst({
          where: {
            code: dto.code,
            deleted: false,
            NOT: { id },
          },
        });
        if (duplicate) {
          throw new RpcException({
            code: status.ALREADY_EXISTS,
            message: `Country with code "${dto.code}" already exists`,
          });
        }
      }

      // Check for duplicate name
      if (dto.name && dto.name !== existing.name) {
        const duplicate = await this.prisma.generalCountry.findFirst({
          where: {
            name: dto.name,
            deleted: false,
            NOT: { id },
          },
        });
        if (duplicate) {
          throw new RpcException({
            code: status.ALREADY_EXISTS,
            message: `Country with name "${dto.name}" already exists`,
          });
        }
      }

      // determine final name and code
      const finalName = dto.name ?? existing.name;
      const finalCode = dto.code ?? existing.code;

      // always regenerate displayName
      const displayName = finalCode ? `${finalName} - ${finalCode}` : finalName;

      return await this.prisma.generalCountry.update({
        where: { id },
        data: {
          name: finalName,
          code: finalCode,
          displayName,
          active: dto.active ?? existing.active,
        },
      });
    } catch (err: any) {
      if (err instanceof RpcException) throw err;

      throw new RpcException({
        code: status.INTERNAL,
        message: err.message || 'Internal server error',
      });
    }
  }


  async deleteCountry(ids: string[]) {
    const idArray = Array.isArray(ids) ? ids : [ids];
    const validIds = idArray.filter(id => id && id.trim() !== '');

    if (validIds.length === 0) {
      throw new RpcException({
        code: status.INVALID_ARGUMENT,
        message: 'No valid IDs provided for deletion',
      });
    } const existingCountries = await this.prisma.generalCountry.findMany({
      where: {
        id: { in: validIds },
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
    await this.prisma.generalCountry.updateMany({
      where: {
        id: { in: foundIds }
      },
      data: {
        deleted: true,
        updatedAt: new Date()
      },
    });


  }

  async countrySearch(dto: SearchGeneralCountryDto) {
    const { page = 1, limit = 10, search } = dto;
    const skip = (page - 1) * limit;

    const where: any = { deleted: false };

    if (search && search.trim() !== '') {
      const term = search.trim();

      where.OR = [
        { name: { contains: term, mode: 'insensitive' } },
        { code: { contains: term, mode: 'insensitive' } },
        { displayName: { contains: term, mode: 'insensitive' } },
      ];
    }

    const [items, total] = await this.prisma.$transaction([
      this.prisma.generalCountry.findMany({
        skip,
        take: limit,
        where,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.generalCountry.count({ where }),
    ]);

    return {
      items,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit)
    };
  }
}