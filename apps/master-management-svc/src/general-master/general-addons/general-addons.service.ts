import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateAddonsDto, SearchAddonsDto, UpdateAddonsDto } from './dto/general-addon.dto';
import { generateIplId } from '@app/shared/utils/iplIdGenerator';
import { RpcException } from '@nestjs/microservices';
import { status } from '@grpc/grpc-js';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class GeneralAddonsService {
   constructor(
            private readonly prisma: PrismaService
          ) { }
 async createGeneralAddons(dto: CreateAddonsDto) {
  try {
    const iplAddonId = await generateIplId({
      prefixSource: dto.name,
      model: this.prisma.generalAddon,
      fieldName: 'iplAddonId',
    });

    const iplProductId = await generateIplId({
      prefixSource: dto.name,
      model: this.prisma.generalProductAddonMap,
      fieldName: 'iplProductId',
    });

    // Step 1: Create the addon
    const addon = await this.prisma.generalAddon.create({
      data: {
        iplAddonId,
        name: dto.name,
        description: dto.description,
        autoApply: dto.autoApply,
        mandatory: dto.mandatory,
        active: dto.active ?? true,
        
      },
    });

    // Step 2: Create the mapping to product
    const addonProductMap = await this.prisma.generalProductAddonMap.create({
      data: {
        iplProductId,
        productId: dto.productId,   
        addonId: addon.id,          
        policyTypeId: dto.policyTypeId, 
        iplPolicyTypeId: dto.iplPolicyTypeId,
      },
    });

    return { addon, addonProductMap };
  } catch (error: any) {
    throw new RpcException({
      code: status.INTERNAL,
      message: error.message || 'Internal server error',
    });
  }
}



  async listGeneralAddonsAll() {
  const financer = await this.prisma.generalAddon.findMany();

  if (financer.length === 0) throw new NotFoundException('No Addons value found');

  return { items: financer };
}
  async getGeneralAddons(id: string) {
    const financer = await this.prisma.generalAddon.findUnique({
      where: { id },
    });
    if (!financer) throw new NotFoundException(`Addons  with ID ${id} not found`);
    return financer;
  }

async listGeneralAddons(
  page: number,
  limit: number,
  filters: {
    active?: boolean;
    deleted?: boolean;
    createdBy?: string;
    updatedBy?: string;
    name?: string;
    description?: string;
    autoApply?: boolean;
    mandatory?: boolean;
  },
  sort?: number
): Promise<{ items: any[]; total: number }> {
  const where: any = {};

  // Apply filters
  if (filters.active !== undefined) where.active = filters.active;
  if (filters.deleted !== undefined) where.deleted = filters.deleted;
  if (filters.createdBy) where.createdBy = filters.createdBy;
  if (filters.updatedBy) where.updatedBy = filters.updatedBy;
  if (filters.autoApply !== undefined) where.autoApply = filters.autoApply;
  if (filters.mandatory !== undefined) where.mandatory = filters.mandatory;

  if (filters.name) {
    where.name = {
      contains: filters.name,
      mode: "insensitive",
    };
  }

  if (filters.description) {
    where.description = {
      contains: filters.description,
      mode: "insensitive",
    };
  }

  const skip = (page - 1) * limit;

  // Sorting by name
  const sortDirection = sort === 1 ? "desc" : "asc";

  const [items, total] = await this.prisma.$transaction([
    this.prisma.generalAddon.findMany({
      where,
      skip,
      take: limit,
      orderBy: { name: sortDirection },
    }),
    this.prisma.generalAddon.count({ where }),
  ]);

  return { items, total };
}


  async updateGeneralAddons(id: string, dto: UpdateAddonsDto) {
  const existing = await this.prisma.generalAddon.findUnique({ where: { id } });

  if (!existing) {
    throw new RpcException({
      code: status.NOT_FOUND,
      message: `Addon with ID ${id} not found`,
    });
  }

  return this.prisma.generalAddon.update({
    where: { id },
    data: {
      name: dto.name ?? existing.name,
      description: dto.description ?? existing.description,
      autoApply: dto.autoApply ?? existing.autoApply,
      mandatory: dto.mandatory ?? existing.mandatory,
      active: dto.active ?? existing.active,
      updatedAt: new Date(),
    },
  });
}




  async deleteGeneralAddons(id: string) {
  const existing = await this.prisma.generalAddon.findUnique({
    where: { id },
  });

  if (!existing) throw new NotFoundException(`Addons with ID ${id} not found`);

  await this.prisma.generalAddon.delete({
    where: { id },
  });

  return { message: `Addons with ID ${id} deleted successfully` };
}


  async GeneralAddonsSearch(dto: SearchAddonsDto) {
  const { page = 1, limit = 10, search } = dto;
  const skip = (page - 1) * limit;
  const where: any = { deleted: false };

  if (search && search.trim() !== '') {
    const term = search.trim();
    where.OR = [
      { name: { contains: term, mode: 'insensitive' } },
    ];
  }

  const [items, total] = await this.prisma.$transaction([
    this.prisma.generalAddon.findMany({
      skip,
      take: limit,
      where,
      orderBy: { createdAt: 'desc' },
    }),
    this.prisma.generalAddon.count({ where }),
  ]);

  return { items, total, page, limit };
}
}
