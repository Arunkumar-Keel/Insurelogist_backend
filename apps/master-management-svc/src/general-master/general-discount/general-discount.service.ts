import { Injectable } from '@nestjs/common';
import { generateIplId } from '@app/shared/utils/iplIdGenerator';
import { CreateGeneralDiscountDto, UpdateGeneralDiscountDto } from './dto/general-discount.dto';
import { RpcException } from '@nestjs/microservices';
import { status } from '@grpc/grpc-js';
import { PrismaService } from '../../prisma/prisma.service';
import { buildQueryOptions } from '@app/shared/utils/query-utils';

@Injectable()
export class GeneralDiscountService {
  constructor(
    private readonly prisma: PrismaService
  ) { }

  async createGeneralDiscount(dto: CreateGeneralDiscountDto) {
    try {
      const iplDiscountId = await generateIplId({
        prefixSource: dto.name,
        model: this.prisma.generalDiscount,
        fieldName: 'iplDiscountId',
      });

      const iplProductId = await generateIplId({
        prefixSource: dto.name,
        model: this.prisma.generalProductDiscountMap,
        fieldName: 'iplProductId',
      });

      return await this.prisma.$transaction(async (tx) => {
        // Step 1: create discount
        const discount = await tx.generalDiscount.create({
          data: {
            iplDiscountId,
            name: dto.name,
            description: dto.description,
            maxLimit: dto.maxLimit,
            autoApply: dto.autoApply,
            mandatory: dto.mandatory,
            active: dto.active ?? true,
          },
        });

        // Step 2: create mapping only if productId is provided
        if (dto.productId) {
          await tx.generalProductDiscountMap.create({
            data: {
              productId: dto.productId,
              iplProductId,
              discountId: discount.id,
              policyTypeId: dto.policyTypeId,
              iplPolicyTypeId: dto.iplPolicyTypeId,
            },
          });
        }

        return discount;
      });
    } catch (error: any) {
      // Handle unique constraint violations
      if (error.code === 'P2002') {
        throw new RpcException({
          code: status.ALREADY_EXISTS,
          message: `Discount with name "${dto.name}" already exists`,
        });
      }

      // Handle foreign key constraint violations
      if (error.code === 'P2003') {
        throw new RpcException({
          code: status.NOT_FOUND,
          message: `Referenced product or policy type does not exist`,
        });
      }

      throw new RpcException({
        code: status.INTERNAL,
        message: error.message || 'Internal server error',
      });
    }
  }

 

  async getGeneralDiscount(id: string) {
    const discount = await this.prisma.generalDiscount.findUnique({
      where: { id, deleted: false },
    });
    
    if (!discount) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: `Discount with ID ${id} not found`,
      });
    }
    
    return discount;
  }

async listGeneralDiscounts(
  page: number,
  limit: number,
  filters: Record<string, any> = {},
  sortBy: string = "name",
  sortOrder: "asc" | "desc" = "asc",
  searchTerm?: string,
  dropdown: boolean = false
) {
  const parsedPage = page && page > 0 ? Number(page) : 1;
  const parsedLimit = limit && limit > 0 ? Number(limit) : 10;

  // Build base query options without productId and policyTypeId
  const { where: baseWhere, orderBy, take, skip, select } = buildQueryOptions({
    entityName: "discount",
    filters: { ...filters }, // Create a copy to avoid mutating original
    sortBy,
    sortOrder,
    searchTerm,
    page: parsedPage,
    limit: dropdown ? 50 : parsedLimit,
    dropdown,
  });

  // Remove productId and policyTypeId from baseWhere as they don't exist on GeneralDiscount
  const { productId, policyTypeId, ...cleanBaseWhere } = baseWhere as any;

  // Create the final where condition with relationship filtering
  const where: any = {
    ...cleanBaseWhere,
  };

  // Handle relationship filtering through productMappings
  if (filters.productId || filters.policyTypeId) {
    where.productMappings = {
      some: {
        ...(filters.productId && { productId: filters.productId }),
        ...(filters.policyTypeId && { policyTypeId: filters.policyTypeId }),
      },
    };
  }

  let discounts: any[];
  let total: number;

  if (dropdown) {
    discounts = await this.prisma.generalDiscount.findMany({
      where,
      orderBy,
      take,
      skip,
      select, 
    });
    total = discounts.length;
  } else {
    [discounts, total] = await this.prisma.$transaction([
      this.prisma.generalDiscount.findMany({
        where,
        orderBy,
        take,
        skip,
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
      this.prisma.generalDiscount.count({ where }),
    ]);
  }

  const items = discounts.map((discount) => {
    if (dropdown) return discount;

    const mapping = discount.productMappings?.[0];
    return {
      id: discount.id,
      iplDiscountId: discount.iplDiscountId,
      name: discount.name,
      description: discount.description,
      maxLimit: discount.maxLimit,
      autoApply: discount.autoApply,
      mandatory: discount.mandatory,
      active: discount.active,
      createdBy: discount.createdBy,
      updatedBy: discount.updatedBy,
      createdAt: discount.createdAt,
      updatedAt: discount.updatedAt,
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
    currentPage: dropdown ? 0 : parsedPage,
    totalPages: dropdown ? 0 : Math.ceil(total / parsedLimit),
    limit: dropdown ? items.length : parsedLimit,
  };
}


  async updateGeneralDiscount(id: string, dto: UpdateGeneralDiscountDto) {
    const existing = await this.prisma.generalDiscount.findUnique({ 
      where: { id, deleted: false } 
    });

    if (!existing) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: `Discount with ID ${id} not found`,
      });
    }

    // Check for duplicate name if it's being updated
    if (dto.name && dto.name !== existing.name) {
      const duplicate = await this.prisma.generalDiscount.findFirst({
        where: {
          name: dto.name,
          deleted: false,
          NOT: { id },
        },
      });

      if (duplicate) {
        throw new RpcException({
          code: status.ALREADY_EXISTS,
          message: `Discount with name "${dto.name}" already exists`,
        });
      }
    }

    return this.prisma.generalDiscount.update({
      where: { id },
      data: {
        name: dto.name ?? existing.name,
        description: dto.description ?? existing.description,
        maxLimit: dto.maxLimit ?? existing.maxLimit,
        autoApply: dto.autoApply ?? existing.autoApply,
        mandatory: dto.mandatory ?? existing.mandatory,
        active: dto.active ?? existing.active,
        updatedAt: new Date(),
      },
    });
  }

 async deleteGeneralDiscount(ids: string[] | string) {
  const idArray = Array.isArray(ids) ? ids : [ids];

  const existing = await this.prisma.generalDiscount.findMany({
    where: {
      id: { in: idArray },
      deleted: false,
    },
  });

  const foundIds = existing.map(discount => discount.id);
  const notFoundIds = idArray.filter(id => !foundIds.includes(id));

  if (notFoundIds.length > 0) {
    throw new RpcException({
      code: status.NOT_FOUND,
      message: `Discount with IDs ${notFoundIds.join(', ')} not found or already deleted`,
    });
  }

  // Transaction: mark discounts as deleted & remove mappings
  const result = await this.prisma.$transaction(async (tx) => {
    // Soft delete discounts
    const discountUpdate = await tx.generalDiscount.updateMany({
      where: { id: { in: foundIds } },
      data: { deleted: true },
    });

    // Remove associated product mappings
    const mappingDelete = await tx.generalProductDiscountMap.deleteMany({
      where: { discountId: { in: foundIds } },
    });

    return {
      discountsDeleted: discountUpdate.count,
      mappingsDeleted: mappingDelete.count,
    };
  });

  return {
    message: `Deleted successfully`,
    deletedDiscounts: result.discountsDeleted,
    deletedMappings: result.mappingsDeleted,
  };
}

}