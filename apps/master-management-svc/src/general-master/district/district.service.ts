import { Injectable } from '@nestjs/common';
import { CreateGeneralDistrictDto, SearchGeneralDistrictDto, UpdateGeneralDistrictDto } from './dto/district.dto';
import { generateIplId } from '@app/shared/utils/iplIdGenerator';
import { RpcException } from '@nestjs/microservices';
import { status } from '@grpc/grpc-js';
import { PrismaService } from '../../prisma/prisma.service';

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

 async listDistrict(
  page: number,
  limit: number,
  filters: Record<string, any> = {}
): Promise<{
  items: any[];
  total: number;
  currentPage: number;
  totalPages: number;
  limit: number;
}> {
  const skip = (page - 1) * limit;
  const { countryId, stateId } = filters;

  const where: any = {
    deleted: false,
  };

  if (stateId) {
    where.stateId = stateId;
  }

  if (countryId) {
    where.state = {
      ...where.state,
      countryId,
    };
  }

  const [items, total] = await Promise.all([
    this.prisma.generalDistrict.findMany({
      skip,
      take: limit,
      where,
      include: {
        state: {
          include: {
            country: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    }),
    this.prisma.generalDistrict.count({ where }),
  ]);

  const totalPages = Math.ceil(total / limit);

  const mappedItems = items.map((district) => ({
    id: district.id,
    iplDistrictId: district.iplDistrictId,
    iplStateId: district.iplStateId,
    stateId: district.stateId,
    name: district.name,
    displayName: district.displayName,
    active: district.active,
    createdAt: district.createdAt,
    updatedAt: district.updatedAt,
    state: district.state
      ? {
          id: district.state.id,
          name: district.state.name,
          code: district.state.code,
          displayName: district.state.displayName,
          country: district.state.country
            ? {
                id: district.state.country.id,
                name: district.state.country.name,
                code: district.state.country.code,
                displayName: district.state.country.displayName,
                active: district.state.country.active,
              }
            : null,
        }
      : null,
  }));

  return {
    items: mappedItems,
    total,
    currentPage: page,
    totalPages,
    limit,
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


  async deleteDistrict(id: string) {
    const existing = await this.prisma.generalDistrict.findUnique({
      where: { id, deleted: false },
    });

    if (!existing) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: `District with ID ${id} not found`,
      });
    }

    // Soft delete instead of hard delete
    await this.prisma.generalDistrict.update({
      where: { id },
      data: { deleted: true },
    });

    return { message: `District with ID ${id} deleted successfully` };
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