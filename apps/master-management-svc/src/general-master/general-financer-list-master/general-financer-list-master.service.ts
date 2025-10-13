import { status } from '@grpc/grpc-js';
import { Injectable } from '@nestjs/common';
import { RpcException } from '@nestjs/microservices';
import { CreateGeneralFinancerListDto, UpdateGeneralFinancerListDto, SearchGeneralFinancerListDto } from './dto/general-financer-list-master.dto';
import { generateIplId } from '@app/shared/utils/iplIdGenerator';
import { PrismaService } from '../../prisma/prisma.service';
import { buildQueryOptions } from '@app/shared/utils/query-utils';

@Injectable()
export class GeneralFinancerListMasterService {
  constructor(
    private readonly prisma: PrismaService
  ) { }

  async createGeneralFinancerListMaster(dto: CreateGeneralFinancerListDto) {
    try {
      const iplFinancerId = await generateIplId({
        prefixSource: dto.name,
        model: this.prisma.generalFinancerList,
        fieldName: 'iplFinancerId',
      });

      const financer = await this.prisma.generalFinancerList.create({
        data: {
          iplFinancerId,
          name: dto.name,
          sortOrder: dto.sortOrder ?? 0,
          active: dto.active ?? true,
        },
      });

      return financer;
    } catch (error: any) {
      // Handle unique constraint violations
      if (error.code === 'P2002') {
        throw new RpcException({
          code: status.ALREADY_EXISTS,
          message: `Financer with name "${dto.name}" already exists`,
        });
      }

      throw new RpcException({
        code: status.INTERNAL,
        message: error.message || "Internal server error",
      });
    }
  }

  async listGeneralFinancerListMasterAll() {
    const financers = await this.prisma.generalFinancerList.findMany({
      where: { deleted: false },
    });

    // Don't throw error if no financers found - return empty array
    return { items: financers };
  }

  async getGeneralFinancerListMaster(id: string) {
    const financer = await this.prisma.generalFinancerList.findUnique({
      where: { id, deleted: false },
    });
    
    if (!financer) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: `Financer List Master with ID ${id} not found`,
      });
    }
    
    return financer;
  }

 async listGeneralFinancerListMaster(
  page: number = 1,
  limit: number = 10,
  filters: {
    active?: boolean;
    deleted?: boolean;
    createdBy?: string;
    updatedBy?: string;
    name?: string;
  } = {},
  sortBy: string = 'sortOrder', 
  sortOrder: 'asc' | 'desc' = 'desc',
  searchTerm?: string,
  dropdown: boolean = false
) {
  console.log(limit,page,"hbbh")
  const { where, orderBy, take, skip, select } = buildQueryOptions({
    entityName: 'financer', 
    filters,
    sortBy,
    sortOrder,
    searchTerm,
    page,
    limit,
    dropdown,
    deletedField: 'deleted', 
  });

  const query: any = {
    where,
    orderBy,
  };

  if (dropdown && select) query.select = select;

  if (!dropdown) {
    if (take) query.take = take;
    if (skip) query.skip = skip;
  }

  const [items, total] = await this.prisma.$transaction([
    this.prisma.generalFinancerList.findMany(query),
    this.prisma.generalFinancerList.count({ where }),
  ]);

  return {
    items,
    totalItems: total,
    currentPage: dropdown ? 0 : page,
    totalPages: dropdown ? 0 : Math.ceil(total / limit),
  };
}


  async updateGeneralFinancerListMaster(id: string, dto: UpdateGeneralFinancerListDto) {
    const existing = await this.prisma.generalFinancerList.findUnique({ 
      where: { id, deleted: false } 
    });

    if (!existing) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: `Financer List Master with ID ${id} not found`,
      });
    }

    // Check for duplicate name if it's being updated
    if (dto.name && dto.name !== existing.name) {
      const duplicate = await this.prisma.generalFinancerList.findFirst({
        where: {
          name: dto.name,
          deleted: false,
          NOT: { id },
        },
      });

      if (duplicate) {
        throw new RpcException({
          code: status.ALREADY_EXISTS,
          message: `Financer with name "${dto.name}" already exists`,
        });
      }
    }

    return this.prisma.generalFinancerList.update({
      where: { id },
      data: {
        name: dto.name ?? existing.name,
        sortOrder: dto.sortOrder ?? existing.sortOrder,
        active: dto.active ?? existing.active,
        updatedAt: new Date(),
      },
    });
  }

async deleteGeneralFinancerListMaster(ids: string[] | string) {
  // Convert single string to array
  const idArray = Array.isArray(ids) ? ids : [ids];

  const existing = await this.prisma.generalFinancerList.findMany({
    where: { 
      id: { in: idArray },
      deleted: false 
    },
  });

  const foundIds = existing.map(financer => financer.id);
  const notFoundIds = idArray.filter(id => !foundIds.includes(id));

  if (notFoundIds.length > 0) {
    throw new RpcException({
      code: status.NOT_FOUND,
      message: `Financers with IDs ${notFoundIds.join(', ')} not found or already deleted`,
    });
  }

  // Soft delete instead of hard delete
  await this.prisma.generalFinancerList.updateMany({
    where: { 
      id: { in: foundIds } 
    },
    data: { 
      deleted: true,
      updatedAt: new Date() 
    },
  });

  return { 
    message: `Deleted successfully`,
    deletedCount: foundIds.length 
  };
}


  async GeneralFinancerListMasterSearch(dto: SearchGeneralFinancerListDto) {
    const { page = 1, limit = 10, search } = dto;
    const skip = (page - 1) * limit;
    const where: any = { deleted: false };

    if (search && search.trim() !== '') {
      const term = search.trim();
      where.OR = [
        { name: { contains: term, mode: 'insensitive' } },
        { iplFinancerId: { contains: term, mode: 'insensitive' } },
      ];
    }

    const [items, total] = await this.prisma.$transaction([
      this.prisma.generalFinancerList.findMany({
        skip,
        take: limit,
        where,
        orderBy: { sortOrder: 'desc', name: 'asc' },
      }),
      this.prisma.generalFinancerList.count({ where }),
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