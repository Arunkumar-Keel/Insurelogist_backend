import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { RpcException } from '@nestjs/microservices';
import { status } from '@grpc/grpc-js';
import { CreateGeneralStateDto, UpdateGeneralStateDto, SearchGeneralStateDto } from './dto/state.dto';
import { generateIplId } from '@app/shared/utils/iplIdGenerator';
import { buildQueryOptions } from '@app/shared/utils/query-utils';

@Injectable()
export class StateService {
  constructor(
    private readonly prisma: PrismaService
  ) { }

  async createGeneralState(dto: CreateGeneralStateDto) {
    try {
      // Generate IPL State ID, not Country ID
      const iplStateId = await generateIplId({
        prefixSource: dto.code || dto.name,
        model: this.prisma.generalState,
        fieldName: 'iplStateId',
      });
      const displayName = dto.code
        ? `${dto.name} - ${dto.code}`
        : dto.name;
      return await this.prisma.generalState.create({
        data: {
          countryId: dto.countryId,
          name: dto.name,
          code: dto.code,
          displayName,
          active: dto.active ?? true,
          createdBy: dto.createdBy,
          iplStateId,
          iplCountryId: dto.countryId,
        },
      });
    } catch (err: any) {
      if (err.code === 'P2002') {
        throw new RpcException({
          code: status.ALREADY_EXISTS,
          message: `State with this ${err.meta?.target?.join(', ')} already exists`,
        });
      }

      if (err.code === 'P2003') {
        throw new RpcException({
          code: status.NOT_FOUND,
          message: `Referenced country with ID ${dto.countryId} does not exist`,
        });
      }

      throw new RpcException({
        code: status.INTERNAL,
        message: err.message || 'Internal server error',
      });
    }
  }
async getStateIplId(iplStateId: string) {
  const state = await this.prisma.generalState.findFirst({ 
    where: { iplStateId } 
  });
  if (!state) throw new RpcException(`State with IPL ID ${iplStateId} not found`);
  return state;
}
 

 async getState(id: string) {
  const state = await this.prisma.generalState.findUnique({
    where: { id, deleted: false },
    include: {
      country: {
        select: {
          id: true,
          iplCountryId: true,
          name: true,
          code: true,
          displayName: true,
          active: true,
        },
      },
    },
  });
  
  if (!state) {
    throw new RpcException({
      code: status.NOT_FOUND,
      message: `State with ID ${id} not found`,
    });
  }

  return {
    id: state.id,
    iplStateId: state.iplStateId ?? null,      
    iplCountryId: state.iplCountryId ?? null,  
    countryId: state.countryId,               
    name: state.name,
    code: state.code,
    displayName: state.displayName,
    active: state.active,
    createdAt: state.createdAt,
    updatedAt: state.updatedAt,
    deleted: state.deleted,                   
    createdBy: state.createdBy,                
    updatedBy: state.updatedBy,                
    country: state.country
      ? {
          id: state.country.id,
          iplCountryId: state.country.iplCountryId, 
          name: state.country.name,
          code: state.country.code,
          displayName: state.country.displayName,
          active: state.country.active,
        }
      : null,
  };
}

async listState(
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
  const isPaginated = page && limit && limit > 0;

  const { where, orderBy, take, skip } = buildQueryOptions({
    entityName: "state",
    filters,
    searchTerm,
    sortBy,
    sortOrder,
    page: page ?? 0,
    limit: limit ?? 0,
    dropdown,
  });

  const include = {
    country: {
      select: {
        id: true,
        iplCountryId: true,
        name: true,
        code: true,
        displayName: true,
        active: true,
      },
    },
  };

  if (dropdown) {
    const allItems = await this.prisma.generalState.findMany({
      where,
      orderBy,
      include,
    });

    const uniqueItems = Array.from(
      new Map(allItems.map((s) => [s.iplStateId ?? s.id, s])).values()
    );

    const mapped = uniqueItems.map((s) => ({
      id: s.id,
      iplStateId: s.iplStateId ?? null,    
      displayName: s.displayName,
     
    }));

    return {
      items: mapped,
      total: mapped.length,
      currentPage: 1,
      totalPages: 1,
      limit: mapped.length,
    };
  }

  let items: any[];
  let total: number;

  if (!isPaginated) {
    items = await this.prisma.generalState.findMany({
      where,
      orderBy,
      include,
    });
    total = items.length;
  } else {
    [items, total] = await Promise.all([
      this.prisma.generalState.findMany({
        where,
        orderBy,
        skip,
        take,
        include,
      }),
      this.prisma.generalState.count({ where }),
    ]);
  }

  const mappedItems = items.map((s: any) => ({
    id: s.id,
    iplStateId: s.iplStateId ?? null,
    iplCountryId: s.iplCountryId ?? null,
    countryId: s.countryId,
    name: s.name,
    code: s.code,
    displayName: s.displayName,
    active: s.active,
    deleted: s.deleted,
    createdBy: s.createdBy,
    updatedBy: s.updatedBy,
    createdAt: s.createdAt?.toISOString() ?? null,
    updatedAt: s.updatedAt?.toISOString() ?? null,
    country: s.country
      ? {
          id: s.country.id,
          iplCountryId: s.country.iplCountryId,
          name: s.country.name,
          code: s.country.code,
          displayName: s.country.displayName,
          active: s.country.active,
        }
      : null,
  }));

  const totalPages = take ? Math.ceil(total / take) : 1;

  return {
    items: mappedItems,
    total,
    currentPage: page ?? 0,
    totalPages,
    limit: isPaginated ? limit! : total,
  };
}





  async updateState(id: string, dto: UpdateGeneralStateDto) {
    const existing = await this.prisma.generalState.findUnique({
      where: { id, deleted: false },
    });

    if (!existing) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: `State with ID ${id} not found`,
      });
    }

    if (dto.code && dto.code !== existing.code) {
      const duplicate = await this.prisma.generalState.findFirst({
        where: {
          code: dto.code,
          deleted: false,
          NOT: { id },
        },
      });
      if (duplicate) {
        throw new RpcException({
          code: status.ALREADY_EXISTS,
          message: `State with code "${dto.code}" already exists`,
        });
      }
    }

    // Check for duplicate name
    if (dto.name && dto.name !== existing.name) {
      const duplicate = await this.prisma.generalState.findFirst({
        where: {
          name: dto.name,
          deleted: false,
          NOT: { id },
        },
      });
      if (duplicate) {
        throw new RpcException({
          code: status.ALREADY_EXISTS,
          message: `State with name "${dto.name}" already exists`,
        });
      }
    }

    return this.prisma.generalState.update({
      where: { id },
      data: {
        name: dto.name ?? existing.name,
        code: dto.code ?? existing.code,
        displayName: dto.displayName ?? existing.displayName,
        active: dto.active ?? existing.active,
      },
    });
  }

 async deleteState(ids: string[] | string) {
  const idArray = Array.isArray(ids) ? ids : [ids];

  const existing = await this.prisma.generalState.findMany({
    where: { 
      id: { in: idArray },
      deleted: false,
    },
  });

  const foundIds = existing.map(state => state.id);
  const notFoundIds = idArray.filter(id => !foundIds.includes(id));

  if (notFoundIds.length > 0) {
    throw new RpcException({
      code: status.NOT_FOUND,
      message: `States with IDs ${notFoundIds.join(', ')} not found or already deleted`,
    });
  }

  await this.prisma.generalState.updateMany({
    where: { id: { in: idArray } },
    data: { deleted: true },
  });

  
}




  async stateSearch(dto: SearchGeneralStateDto) {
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

    const [states, total] = await this.prisma.$transaction([
      this.prisma.generalState.findMany({
        skip,
        take: limit,
        where,
        orderBy: { createdAt: 'desc' },
        include: { country: true },
      }),
      this.prisma.generalState.count({ where }),
    ]);

    const items = states.map(state => ({
      id: state.id,
      iplStateId: state.iplStateId,
      iplCountryId: state.iplCountryId,
      countryId: state.countryId,
      name: state.name,
      code: state.code,
      displayName: state.displayName,
      active: state.active,
      createdBy: state.createdBy,
      updatedBy: state.updatedBy,
      deleted: state.deleted,
      createdAt: state.createdAt,
      updatedAt: state.updatedAt,
      country: state.country
        ? {
          id: state.country.id,
          name: state.country.name,
          code: state.country.code,
          displayName: state.country.displayName,
          active: state.country.active,
        }
        : null,
    }));

    return {
      items,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit)
    };
  }
}