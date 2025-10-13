import { Injectable } from '@nestjs/common';
import { CreateGeneralDistrictDto, SearchGeneralDistrictDto, UpdateGeneralDistrictDto } from './dto/district.dto';
import { generateIplId } from '@app/shared/utils/iplIdGenerator';
import { RpcException } from '@nestjs/microservices';
import { status } from '@grpc/grpc-js';
import { PrismaService } from '../../prisma/prisma.service';
import { buildQueryOptions } from '@app/shared/utils/query-utils';

@Injectable()
export class DistrictService {
  constructor(
    private readonly prisma: PrismaService
  ) { }

 async createGeneralDistrict(dto: CreateGeneralDistrictDto) {
  try {
    const state = await this.prisma.generalState.findUnique({
      where: { id: dto.stateId },
      select: { name: true, iplStateId: true },
    });

    if (!state) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: `Referenced state with ID ${dto.stateId} does not exist`,
      });
    }

    const iplDistrictId = await generateIplId({
      prefixSource: dto.name,
      model: this.prisma.generalDistrict,
      fieldName: 'iplDistrictId',
    });

    const displayName = `${dto.name} - ${state.name}`;

    return await this.prisma.generalDistrict.create({
      data: {
        stateId: dto.stateId,
        iplStateId: state.iplStateId, 
        name: dto.name,
        displayName,
        iplDistrictId,
        active: dto.active ?? true,
        createdBy: dto.createdBy,
      },
    });
  } catch (error: any) {
    if (error.code === 'P2002') {
      const target = Array.isArray(error.meta?.target)
        ? (error.meta?.target as string[]).join(', ')
        : 'field';

      throw new RpcException({
        code: status.ALREADY_EXISTS,
        message: `GeneralDistrict with this ${target} already exists`,
      });
    }

    if (error.code === 'P2003') {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: `Referenced state with ID ${dto.stateId} does not exist`,
      });
    }

    throw new RpcException({
      code: status.INTERNAL,
      message: error.message || 'Internal server error',
    });
  }
}


  
  async getDistrict(id: string) {
  const district = await this.prisma.generalDistrict.findUnique({
    where: { id, deleted: false },
    include: {
      state: {
        include: {
          country: true, 
        },
      },
    },
  });

  if (!district) {
    throw new RpcException({
      code: status.NOT_FOUND,
      message: `District with ID ${id} not found`,
    });
  }

  return {
    id: district.id,
    iplDistrictId: district.iplDistrictId,
    iplStateId: district.iplStateId,
    stateId: district.stateId,
    name: district.name,
    displayName: district.displayName,
    active: district.active,
    createdBy: district.createdBy,
    updatedBy: district.updatedBy,
    deleted: district.deleted,
    createdAt: district.createdAt,
    updatedAt: district.updatedAt,
    state: district.state
      ? {
          id: district.state.id,
          iplStateId: district.state.iplStateId,
          iplCountryId: district.state.iplCountryId,
          name: district.state.name,
          code: district.state.code,
          displayName: district.state.displayName,
          active: district.state.active,
          createdAt: district.state.createdAt,
          updatedAt: district.state.updatedAt,
          country: district.state.country
            ? {
                id: district.state.country.id,
                iplCountryId: district.state.country.iplCountryId,
                name: district.state.country.name,
                code: district.state.country.code,
                displayName: district.state.country.displayName,
                active: district.state.country.active,
                createdAt: district.state.country.createdAt,
                updatedAt: district.state.country.updatedAt,
              }
            : null,
        }
      : null,
  };
}

 async getDistrictIplId(iplDistrictId: string) {
    const district = await this.prisma.generalDistrict.findFirst({
      where: { iplDistrictId }
    });
    if (!district) throw new RpcException(`District with IPL ID ${district} not found`);
    return district;
  }
async listDistrict(
  page?: number,
  limit?: number,
  filters: Record<string, any> = {},
  sortBy: string = "createdAt",
  sortOrder: "asc" | "desc" = "desc",
  searchTerm?: string,
  dropdown: boolean = false
): Promise<{
  items: any[];
  total: number;
  currentPage: number;
  totalPages: number;
  limit: number;
}> {
  // Determine if we need pagination
  const isPaginated = !!page && !!limit;
  const currentPage = isPaginated ? page! : 1;
  const pageSize = isPaginated ? limit! : undefined; // undefined = no limit
  const skip = isPaginated ? (currentPage - 1) * pageSize! : undefined;

  // Build query options
  const { where, orderBy, select } = buildQueryOptions({
    entityName: "district",
    filters,
    searchTerm,
    sortBy,
    sortOrder,
    dropdown,
  });

  let items: any[] = [];
  let total = 0;
  if (dropdown) {
    // Dropdown: only selected fields
    items = await this.prisma.generalDistrict.findMany({
      where,
      orderBy,
      select,
    });
    total = items.length;
  } else {
    // Full data
    [items, total] = await Promise.all([
      this.prisma.generalDistrict.findMany({
        where,
        skip,
        take: pageSize, // if undefined, Prisma returns all
        orderBy,
        include: {
          state: {
            include: { country: true },
          },
        },
      }),
      this.prisma.generalDistrict.count({ where }),
    ]);
  }

  // Map items
  const mappedItems = items.map((district) => {
    if (dropdown) {
      return {
        id: district.id,
        iplDistrictId: district.iplDistrictId ?? null,
        stateId: district.stateId,
        name: district.name,
        displayName: district.displayName,
      };
    }

    return {
      id: district.id,
      iplDistrictId: district.iplDistrictId ?? null,
      iplStateId: district.iplStateId ?? null,
      stateId: district.stateId,
      name: district.name,
      displayName: district.displayName,
      active: district.active,
      deleted: district.deleted,
      createdBy: district.createdBy,
      updatedBy: district.updatedBy,
      createdAt: district.createdAt?.toISOString() ?? null,
      updatedAt: district.updatedAt?.toISOString() ?? null,
      state: district.state
        ? {
            id: district.state.id,
            iplStateId: district.state.iplStateId ?? null,
            name: district.state.name,
            code: district.state.code,
            displayName: district.state.displayName,
            country: district.state.country
              ? {
                  id: district.state.country.id,
                  iplCountryId: district.state.country.iplCountryId ?? null,
                  name: district.state.country.name,
                  code: district.state.country.code,
                  displayName: district.state.country.displayName,
                  active: district.state.country.active,
                }
              : null,
          }
        : null,
    };
  });

  const effectiveLimit = dropdown ? mappedItems.length : pageSize ?? mappedItems.length;
  const totalPages = effectiveLimit > 0 ? Math.ceil(total / effectiveLimit) : 1;
  return {
    items: mappedItems,
    total,
    currentPage,
    totalPages,
    limit: effectiveLimit,
  };
}







 async updateDistrict(id: string, dto: UpdateGeneralDistrictDto) {
  const existing = await this.prisma.generalDistrict.findUnique({
    where: { id, deleted: false },
  });

  if (!existing) {
    throw new RpcException({
      code: status.NOT_FOUND,
      message: `District with ID ${id} not found`,
    });
  }

  // Check for duplicate name within the same state
  const finalStateId = dto.stateId ?? existing.stateId;
  const finalName = dto.name ?? existing.name;

  if (dto.name && dto.name !== existing.name) {
    const duplicate = await this.prisma.generalDistrict.findFirst({
      where: {
        stateId: finalStateId,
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

  // fetch state to regenerate displayName
  const state = await this.prisma.generalState.findUnique({
    where: { id: finalStateId },
    select: { name: true },
  });

  if (!state) {
    throw new RpcException({
      code: status.NOT_FOUND,
      message: `Referenced state with ID ${finalStateId} does not exist`,
    });
  }

  const displayName = `${finalName} - ${state.name}`;

  return this.prisma.generalDistrict.update({
    where: { id },
    data: {
      stateId: finalStateId,
      name: finalName,
      displayName,   
      active: dto.active ?? existing.active,
    },
  });
}


  async deleteDistrict(ids: string[] | string) {
    const idArray = Array.isArray(ids) ? ids : [ids];
    const validIds = idArray.filter(id => id && id.trim() !== '');

  if (validIds.length === 0) {
    throw new RpcException({
      code: status.INVALID_ARGUMENT,
      message: 'No valid IDs provided for deletion',
    });
  }

  const existing = await this.prisma.generalDistrict.findMany({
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
  await this.prisma.generalDistrict.updateMany({
    where: {
      id: { in: foundIds }
    },
    data: {
      deleted: true,
      updatedAt: new Date()
    },
  });
}


  async districtSearch(dto: SearchGeneralDistrictDto) {
    const { page = 1, limit = 10, search } = dto;
    const skip = (page - 1) * limit;

    const where: any = { deleted: false };

    if (search && search.trim() !== '') {
      const term = search.trim();
      where.OR = [
        { name: { contains: term, mode: 'insensitive' } },
        { displayName: { contains: term, mode: 'insensitive' } },
      ];
    }

    const [districts, total] = await this.prisma.$transaction([
      this.prisma.generalDistrict.findMany({
        skip,
        take: limit,
        where,
        orderBy: { createdAt: 'desc' },
        include: { state: true },
      }),
      this.prisma.generalDistrict.count({ where }),
    ]);

    return {
      items: districts.map(d => ({
        id: d.id,
        iplDistrictId: d.iplDistrictId,
        iplStateId: d.iplStateId,
        stateId: d.stateId,
        name: d.name,
        displayName: d.displayName,
        active: d.active,
        createdBy: d.createdBy,
        updatedBy: d.updatedBy,
        deleted: d.deleted,
        state: d.state
          ? {
              id: d.state.id,
              iplStateId: d.state.iplStateId,
              name: d.state.name,
              code: d.state.code,
              displayName: d.state.displayName,
            }
          : null,
      })),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }
}