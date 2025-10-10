import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { RpcException } from '@nestjs/microservices';
import { status } from '@grpc/grpc-js';
import { CreateGeneralStateDto, UpdateGeneralStateDto, SearchGeneralStateDto } from './dto/state.dto';
import { generateIplId } from '@app/shared/utils/iplIdGenerator';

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
        ? `${dto.name}-${dto.code}`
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
  page: number,
  limit: number,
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
  const skip = (page - 1) * limit;
  const { countryId, active, createdBy, updatedBy, deleted, name, code, displayName } = filters;

  const whereCondition: any = {
    deleted: deleted ?? false,
  };

  if (countryId) whereCondition.countryId = countryId;
  if (active !== undefined) whereCondition.active = active;
  if (createdBy) whereCondition.createdBy = createdBy;
  if (updatedBy) whereCondition.updatedBy = updatedBy;
  if (name) whereCondition.name = { contains: name, mode: 'insensitive' };
  if (code) whereCondition.code = { contains: code, mode: 'insensitive' };
  if (displayName) whereCondition.displayName = { contains: displayName, mode: 'insensitive' };

  // Add searchTerm support
  if (searchTerm) {
    whereCondition.OR = [
      { name: { contains: searchTerm, mode: 'insensitive' } },
      { code: { contains: searchTerm, mode: 'insensitive' } },
      { displayName: { contains: searchTerm, mode: 'insensitive' } },
    ];
  }

  // 🟢 If dropdown = true, return minimal fields only (optimized query)
  if (dropdown) {
    const items = await this.prisma.generalState.findMany({
      where: whereCondition,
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
      orderBy: { [sortBy]: sortOrder },
    });

    const mappedItems = items.map((state) => ({
      id: state.id,
      iplStateId: state.iplStateId ?? null,
      iplCountryId: state.iplCountryId ?? null,
      countryId: state.countryId,
      name: state.name,
      code: state.code,
      displayName: state.displayName,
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
    }));

    return {
      items: mappedItems,
      total: mappedItems.length,
      currentPage: 1,
      totalPages: 1,
      limit: mappedItems.length,
    };
  }

  // 🟡 Otherwise, return paginated + full details
  const [items, total] = await Promise.all([
    this.prisma.generalState.findMany({
      skip,
      take: limit,
      where: whereCondition,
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
      orderBy: { [sortBy]: sortOrder },
    }),
    this.prisma.generalState.count({ where: whereCondition }),
  ]);

  const mappedItems = items.map((state) => ({
    id: state.id,
    iplStateId: state.iplStateId ?? null,
    iplCountryId: state.iplCountryId ?? null,
    countryId: state.countryId,
    name: state.name,
    code: state.code,
    displayName: state.displayName,
    active: state.active,
    deleted: state.deleted,
    createdBy: state.createdBy,
    updatedBy: state.updatedBy,
    createdAt: state.createdAt?.toISOString() ?? null,
    updatedAt: state.updatedAt?.toISOString() ?? null,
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
  }));

  const totalPages = Math.ceil(total / limit);

  return {
    items: mappedItems,
    total,
    currentPage: page,
    totalPages,
    limit,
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

    // Check for duplicate code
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

  async deleteState(id: string) {
    const existing = await this.prisma.generalState.findUnique({
      where: { id, deleted: false },
    });

    if (!existing) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: `State with ID ${id} not found`,
      });
    }

    // Soft delete instead of hard delete
    await this.prisma.generalState.update({
      where: { id },
      data: { deleted: true },
    });

    return { message: `State with ID ${id} deleted successfully` };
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