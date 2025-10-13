import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateInsurerDistrictDto, UpdateInsurerDistrictDto } from './dto/insurer-district.dto';
import { RpcException } from '@nestjs/microservices';
import { status } from '@grpc/grpc-js/build/src';
import { InsurerValidationService } from '@app/shared/validation';
import { buildQueryOptions } from '@app/shared/utils/query-utils';

@Injectable()
export class InsurerDistrictService {
  constructor(private readonly prisma: PrismaService,
    private readonly insurerValidationService: InsurerValidationService,

  ) { }
  onModuleInit() {
  }
  // Create new district
  async createDistrict(dto: CreateInsurerDistrictDto) {
    try {
      await this.insurerValidationService.verifyInsurer(dto.iplInsurerId);
      await this.insurerValidationService.verifyDistrict(dto.iplDistrictId);

      // Check for duplicates within the same insurer state
      const existingDistrict = await this.prisma.insurerDistrict.findFirst({
        where: {
          insurerStateId: dto.insurerStateId,
          deleted: false,
          name: dto.name,
        },
      });

      if (existingDistrict) {
        throw new RpcException({
          code: status.ALREADY_EXISTS,
          message: `District with name "${dto.name}" already exists in this state`,
        });
      }
      const districtExists = await this.prisma.insurerState.findUnique({
        where: { id: dto.stateId },
      });

      if (!districtExists) {
        throw new RpcException({
          code: status.NOT_FOUND,
          message: `District with ID ${dto.stateId} does not exist`,
        });
      }
      return await this.prisma.insurerDistrict.create({
        data: {
          iplInsurerId: dto.iplInsurerId,
          iplDistrictId: dto.iplDistrictId,
          insurerStateId: dto.insurerStateId,
          stateId: dto.stateId,
          insurerDistrictId: dto.insurerDistrictId,
          name: dto.name,
          active: dto.active ?? true,
          deleted: false,
        },
        include: {
          state: true,
        },
      });
    } catch (err: any) {
      if (err instanceof RpcException) {
        throw err;
      }

      if (err.code === 'P2002') {
        throw new RpcException({
          code: status.ALREADY_EXISTS,
          message: `District with this ${err.meta?.target?.join(', ')} already exists`,
        });
      }

      throw new RpcException({
        code: status.INTERNAL,
        message: err.message || 'Internal server error',
      });
    }
  }

  async getDistrict(id: string) {
    const district = await this.prisma.insurerDistrict.findUnique({
      where: { id },
      include: {
        state: true,
      },
    });
    if (!district) throw new NotFoundException(`District with ID ${id} not found`);
    return district;
  }

  // List districts with pagination
 async listDistrict(
  page: number = 1,
  limit: number = 10,
  stateId?: string,
  countryId?: string, 
  insurerStateId?: string,
  filters: Record<string, any> = {},
  sortBy: string = "name",
  sortOrder: "asc" | "desc" = "asc",
  searchTerm?: string,
  dropdown: boolean = false
) {
  const parsedPage = page && page > 0 ? Number(page) : 0;
  const parsedLimit = limit && limit > 0 ? Number(limit) : 0;

  // Build base filters
  const allFilters = {
    ...filters,
    stateId,
    insurerStateId,
  };

  const { where, orderBy, take, skip, select } = buildQueryOptions({
    entityName: 'insurerDistrict',
    filters: allFilters,
    sortBy,
    sortOrder,
    searchTerm,
    page: parsedPage,
    limit: parsedLimit,
    dropdown,
  });

  let items: any[];
  let total: number;

  if (countryId) {
    where.state = {
      countryId: countryId
    };
  }

  if (dropdown) {
    items = await this.prisma.insurerDistrict.findMany({
      where,
      orderBy,
      take,
      skip,
      select,
    });
    total = items.length;
  } else {
    [items, total] = await this.prisma.$transaction([
      this.prisma.insurerDistrict.findMany({
        where,
        orderBy,
        take,
        skip,
        include: {
          state: {
            include: {
              country: true, 
            },
          },
        },
      }),
      this.prisma.insurerDistrict.count({ where }),
    ]);
  }

  // Transform response for both modes
  const responseItems = items.map((district) => {
    if (dropdown) return district;

    return {
      id: district.id,
      name: district.name,
      displayName: district.displayName,
      stateId: district.stateId,
      insurerStateId: district.insurerStateId,
      iplDistrictId: district.iplDistrictId,
      iplStateId: district.iplStateId,
      active: district.active,
      deleted: district.deleted,
      createdBy: district.createdBy,
      updatedBy: district.updatedBy,
      createdAt: district.createdAt,
      updatedAt: district.updatedAt,
      state: district.state ? {
        id: district.state.id,
        name: district.state.name,
        displayName: district.state.displayName,
        countryId: district.state.countryId,
        country: district.state.country ? {
          id: district.state.country.id,
          name: district.state.country.name,
          displayName: district.state.country.displayName,
        } : null,
      } : null,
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

  // Update district
  async updateDistrict(id: string, dto: UpdateInsurerDistrictDto) {
    try {
      const existing = await this.prisma.insurerDistrict.findUnique({
        where: { id, deleted: false },
      });

      if (!existing) {
        throw new RpcException({
          code: status.NOT_FOUND,
          message: `District with ID ${id} not found`,
        });
      }

      if (dto.iplInsurerId && dto.iplInsurerId !== existing.iplInsurerId) {
        await this.insurerValidationService.verifyInsurer(dto.iplInsurerId);
      }

      if (dto.iplDistrictId && dto.iplDistrictId !== existing.iplDistrictId) {
        await this.insurerValidationService.verifyDistrict(dto.iplDistrictId);
      }

      if (dto.stateId && dto.stateId !== existing.stateId) {
        const stateExists = await this.prisma.insurerState.findUnique({
          where: { id: dto.stateId },
        });
        if (!stateExists) {
          throw new RpcException({
            code: status.NOT_FOUND,
            message: ` state with ID ${dto.stateId} not found`,
          });
        }
      }

      if (dto.name && dto.name !== existing.name) {
        const duplicate = await this.prisma.insurerDistrict.findFirst({
          where: {
            insurerStateId: dto.insurerStateId || existing.insurerStateId,
            name: dto.name,
            deleted: false,
            NOT: { id },
          },
        });

        if (duplicate) {
          throw new RpcException({
            code: status.ALREADY_EXISTS,
            message: `District with name "${dto.name}" already exists in this state`,
          });
        }
      }

      return await this.prisma.insurerDistrict.update({
        where: { id },
        data: {
          ...(dto.iplInsurerId && { iplInsurerId: dto.iplInsurerId }),
          ...(dto.iplDistrictId && { iplDistrictId: dto.iplDistrictId }),
          ...(dto.insurerStateId && { insurerStateId: dto.insurerStateId }),
          ...(dto.stateId && { stateId: dto.stateId }),
          ...(dto.insurerDistrictId && { insurerDistrictId: dto.insurerDistrictId }),
          ...(dto.name && { name: dto.name }),
          ...(dto.active !== undefined && { active: dto.active }),
        },
        include: {
          state: true,
        },
      });
    } catch (err: any) {
      if (err instanceof RpcException) throw err;

      if (err.code === 'P2002') {
        throw new RpcException({
          code: status.ALREADY_EXISTS,
          message: `District with this ${err.meta?.target?.join(', ')} already exists`,
        });
      }

      throw new RpcException({
        code: status.INTERNAL,
        message: err.message || 'Internal server error',
      });
    }
  }


  // Soft delete district
  async deleteDistrict(ids: string[] | string) {
    const idArray = Array.isArray(ids) ? ids : [ids];
    const validIds = idArray.filter(id => id && id.trim() !== '');

  if (validIds.length === 0) {
    throw new RpcException({
      code: status.INVALID_ARGUMENT,
      message: 'No valid IDs provided for deletion',
    });
  }

  const existing = await this.prisma.insurerDistrict.findMany({
    where: {
      id: { in: validIds }, 
      deleted: false
    },
  });

  const foundIds = existing.map(district => district.id);
  const notFoundIds = validIds.filter(id => !foundIds.includes(id));

  if (notFoundIds.length > 0) {
    throw new RpcException({
      code: status.NOT_FOUND,
      message: `District with IDs ${notFoundIds.join(', ')} not found or already deleted`,
    });
  }

  // Soft delete all countries
  await this.prisma.insurerDistrict.updateMany({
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