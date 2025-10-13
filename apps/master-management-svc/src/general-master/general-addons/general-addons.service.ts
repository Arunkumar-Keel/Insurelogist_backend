import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateAddonsDto, SearchAddonsDto, UpdateAddonsDto } from './dto/general-addon.dto';
import { generateIplId } from '@app/shared/utils/iplIdGenerator';
import { RpcException } from '@nestjs/microservices';
import { status } from '@grpc/grpc-js';
import { PrismaService } from '../../prisma/prisma.service';
import { buildQueryOptions } from '@app/shared/utils/query-utils';

@Injectable()
export class GeneralAddonsService {
   constructor(
            private readonly prisma: PrismaService
          ) { }
 async createGeneralAddons(dto: CreateAddonsDto) {
  try {
    // Step 1: Create Addon
    const iplAddonId = await generateIplId({
      prefixSource: dto.name,
      model: this.prisma.generalAddon,
      fieldName: 'iplAddonId',
    });

    const addon = await this.prisma.generalAddon.create({
      data: {
        iplAddonId,
        name: dto.name,
        description: dto.description,
        autoApply: dto.autoApply ?? false,
        mandatory: dto.mandatory ?? false,
        active: dto.active ?? true,
      },
    });

    // Step 2: Validate product & policy references (instead of letting FK error throw)
    if (!dto.productId) {
      throw new RpcException({
        code: status.INVALID_ARGUMENT,
        message: `Missing required field: productId`,
      });
    }
    const productExists = await this.prisma.generalKeyValueStore.findUnique({
      where: { id: dto.productId },
    });
    if (!productExists) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: `Referenced productId ${dto.productId} does not exist`,
      });
    }

    if (!dto.policyTypeId) {
      throw new RpcException({
        code: status.INVALID_ARGUMENT,
        message: `Missing required field: policyTypeId`,
      });
    }
    const policyExists = await this.prisma.generalKeyValueStore.findUnique({
      where: { id: dto.policyTypeId },
    });
    if (!policyExists) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: `Referenced policyTypeId ${dto.policyTypeId} does not exist`,
      });
    }

    // Step 3: Create Product-Addon Mapping
    const iplProductId = await generateIplId({
      prefixSource: 'AP', // or similar
      model: this.prisma.generalProductAddonMap,
      fieldName: 'iplProductId',
    });

    await this.prisma.generalProductAddonMap.create({
      data: {
        iplProductId,
        productId: dto.productId,
        addonId: addon.id,
        policyTypeId: dto.policyTypeId,
        iplPolicyTypeId: dto.iplPolicyTypeId ?? '', // must be string, not String
      },
    });

    return addon;
  } catch (error: any) {
    if (error.code === 'P2003') {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: `Invalid reference: one of productId, addonId, or policyTypeId does not exist.`,
      });
    }
    if (error.code === 'P2002') {
      throw new RpcException({
        code: status.ALREADY_EXISTS,
        message: `Duplicate value: record with this unique field already exists.`,
      });
    }
    throw new RpcException(error.message || 'Internal server error');
  }
}




  async listGeneralAddonsAll() {
  const financer = await this.prisma.generalAddon.findMany();

  if (financer.length === 0) throw new NotFoundException('No Addons value found');

  return { items: financer };
}
async getGeneralAddons(id: string) {
  const addon = await this.prisma.generalAddon.findUnique({
    where: { id },
    include: {
      productMappings: {
        include: {
          product: {
            select: {
              id: true,
              keyName: true,   
              categoryId: true,
              category: {  
                select: {
                  id: true,
                  categoryName: true,
                  description: true,
                  iplIdFormat: true,
                  active: true,
                  keyValues: true,
                }
              }
            },
          },
          policyType: {
            select: {
              id: true,
              keyName: true,   
            },
          },
        },
      },
    },
  });

  if (!addon) throw new NotFoundException(`Addon with ID ${id} not found`);

  const mapping = addon.productMappings?.[0]; 

  const response = {
    id: addon.id,
    iplAddonId: addon.iplAddonId,
    name: addon.name,
    description: addon.description,
    autoApply: addon.autoApply,
    mandatory: addon.mandatory,
    active: addon.active,
    createdBy: addon.createdBy,
    updatedBy: addon.updatedBy,
    createdAt: addon.createdAt,
    updatedAt: addon.updatedAt,
    productId: mapping?.productId || null,
    policyTypeId: mapping?.policyTypeId || null,
    iplPolicyTypeId: mapping?.iplPolicyTypeId || null,
    product: mapping?.product
      ? {
          id: mapping.product.id,
          keyName: mapping.product.keyName,
          categoryId: mapping.product.categoryId,
          category: mapping.product.category ? {
            id: mapping.product.category.id,
            categoryName: mapping.product.category.categoryName,
            description: mapping.product.category.description,
            iplIdFormat: mapping.product.category.iplIdFormat,
            active: mapping.product.category.active,
            keyValues: mapping.product.category.keyValues,
          } : null
        }
      : null,
    policyType: mapping?.policyType
      ? {
          id: mapping.policyType.id,
          keyName: mapping.policyType.keyName,
        }
      : null,
  };

  return response;
}

async getAddonIplId(iplAddonId: string) {
    const addon = await this.prisma.generalAddon.findFirst({
      where: { iplAddonId }
    });
    if (!addon) throw new RpcException(`Addon with IPL ID ${iplAddonId} not found`);
    return addon;
  }





async listGeneralAddons(
  page?: number,
  limit?: number,
  filters: Record<string, any> = {},
  sortBy: string = "name",
  sortOrder: "asc" | "desc" = "asc",
  searchTerm?: string,
  dropdown: boolean | string = false
): Promise<{
  items: any[];
  total: number;
  currentPage?: number;
  totalPages?: number;
  limit?: number;
}> {
  dropdown = dropdown === true || dropdown === "true";


  if (dropdown) {
    const { where, orderBy, select } = buildQueryOptions({
      entityName: "addon",
      filters,
      sortBy,
      sortOrder,
      searchTerm,
      dropdown: true,
    });

    const items = await this.prisma.generalAddon.findMany({
      where,
      orderBy,
      select,
    });

    return {
      items,
      total: items.length,
      currentPage: 0,
      totalPages: 0,
      limit: 0,
    };
  }

  const parsedPage = page && page > 0 ? Number(page) : 1;
  const parsedLimit = limit && limit > 0 ? Number(limit) : 10;
  const skip = (parsedPage - 1) * parsedLimit;

  const { where: baseWhere } = buildQueryOptions({
    entityName: "addon",
    filters: { ...filters },
    sortBy,
    sortOrder,
    searchTerm,
    dropdown: false,
  });

  const { productId, policyTypeId, ...cleanBaseWhere } = baseWhere as any;

  const where: any = {
    ...cleanBaseWhere,
  };

  if (filters.productId || filters.policyTypeId) {
    where.productMappings = {
      some: {
        ...(filters.productId && { productId: filters.productId }),
        ...(filters.policyTypeId && { policyTypeId: filters.policyTypeId }),
      },
    };
  }

  const [addons, total] = await Promise.all([
    this.prisma.generalAddon.findMany({
      where,
      skip,
      take: parsedLimit,
      orderBy: { [sortBy]: sortOrder },
      include: {
        productMappings: {
          include: {
            product: {
              select: {
                id: true,
                keyName: true,
                categoryId: true,
                category: {
                  select: {
                    id: true,
                    categoryName: true,
                    description: true,
                    iplIdFormat: true,
                    active: true,
                    keyValues: true,
                  },
                },
              },
            },
            policyType: { select: { id: true, keyName: true } },
          },
        },
      },
    }),
    this.prisma.generalAddon.count({ where }),
  ]);

  const items = addons.map((addon) => {
    const mapping = addon.productMappings?.[0];
    return {
      id: addon.id,
      iplAddonId: addon.iplAddonId,
      name: addon.name,
      description: addon.description,
      autoApply: addon.autoApply,
      mandatory: addon.mandatory,
      active: addon.active,
      createdBy: addon.createdBy,
      updatedBy: addon.updatedBy,
      createdAt: addon.createdAt,
      updatedAt: addon.updatedAt,
      productId: mapping?.productId ?? null,
      policyTypeId: mapping?.policyTypeId ?? null,
      iplPolicyTypeId: mapping?.iplPolicyTypeId ?? null,
      product: mapping?.product
        ? {
            id: mapping.product.id,
            keyName: mapping.product.keyName,
            categoryId: mapping.product.categoryId,
            category: mapping.product.category
              ? {
                  id: mapping.product.category.id,
                  categoryName: mapping.product.category.categoryName,
                  description: mapping.product.category.description,
                  iplIdFormat: mapping.product.category.iplIdFormat,
                  active: mapping.product.category.active,
                  keyValues: mapping.product.category.keyValues,
                }
              : null,
          }
        : null,
      policyType: mapping?.policyType
        ? {
            id: mapping.policyType.id,
            keyName: mapping.policyType.keyName,
          }
        : null,
    };
  });

  return {
    items,
    total,
    currentPage: parsedPage,
    totalPages: Math.ceil(total / parsedLimit),
    limit: parsedLimit,
  };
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




 async deleteGeneralAddons(ids: string[] | string) {
  const idArray = Array.isArray(ids) ? ids : [ids];

  // Check existing addons
  const existing = await this.prisma.generalAddon.findMany({
    where: { 
      id: { in: idArray },
      deleted: false, // if soft delete, otherwise remove
    },
  });

  const foundIds = existing.map(addon => addon.id);
  const notFoundIds = idArray.filter(id => !foundIds.includes(id));

  if (notFoundIds.length > 0) {
    throw new RpcException({
      code: status.NOT_FOUND,
      message: `Addon with IDs ${notFoundIds.join(', ')} not found or already deleted`,
    });
  }

  // Transaction: mark addons as deleted & remove mappings
  const result = await this.prisma.$transaction(async (tx) => {
    // If soft delete:
    const addonUpdate = await tx.generalAddon.updateMany({
      where: { id: { in: foundIds } },
      data: { deleted: true },
    });

    // Remove associated mappings
    const mappingDelete = await tx.generalProductAddonMap.deleteMany({
      where: { addonId: { in: foundIds } },
    });

    return {
      addonsDeleted: addonUpdate.count,
      mappingsDeleted: mappingDelete.count,
    };
  });

  return {
    message: `Deleted successfully`,
    deletedAddons: result.addonsDeleted,
    deletedMappings: result.mappingsDeleted,
  };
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
