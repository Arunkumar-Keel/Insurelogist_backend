import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateInsurerDiscountDto, UpdateInsurerDiscountDto } from './dto/insurer-discount.dto';
import { RpcException } from '@nestjs/microservices';
import { status } from '@grpc/grpc-js';
import { buildQueryOptions } from '@app/shared/utils/query-utils';

@Injectable()
export class InsurerDiscountService {
  constructor(private readonly prisma: PrismaService) {}

  async createInsurerDiscount(dto: CreateInsurerDiscountDto) {
    try {
      return await this.prisma.$transaction(async (tx) => {
        // Step 1: create discount
        const discount = await tx.insurerDiscount.create({
          data: {
            name: dto.name,
            iplInsurerId: dto.iplInsurerId,
            iplDiscountId: dto.insDiscountId,
            insDiscountId: dto.insDiscountId,
            active: dto.active ?? true,
          },
        });

        // Step 2: create mapping only if product info is provided
        if (dto.internalProductId && dto.iplProductId) {
          await tx.insurerDiscountMap.create({
            data: {
              insurerDiscountId: discount.id,
              internalProductId: dto.internalProductId,
              iplProductId: dto.iplProductId,
              internalPolicyTypeId: dto.internalPolicyTypeId,
              iplPolicyTypeId: dto.iplPolicyTypeId,
            },
          });
        }

        return discount;
      });
    } catch (error: any) {
      if (error.code === 'P2002') {
        throw new RpcException({
          code: status.ALREADY_EXISTS,
          message: `Discount with name "${dto.name}" already exists`,
        });
      }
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

  async getInsurerDiscount(id: string) {
    const discount = await this.prisma.insurerDiscount.findFirst({
      where: { id, deleted: false },
      include: { mappings: true },
    });

    if (!discount) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: `Discount with ID ${id} not found`,
      });
    }

    return discount;
  }

 async listInsurerDiscounts(
  page: number,
  limit: number,
  filters: Record<string, any> = {},
  sortBy: string = 'createdAt',
  sortOrder: 'asc' | 'desc' = 'desc',
  searchTerm?: string,
  dropdown: boolean = false,
) {
  const parsedPage = Math.max(page || 1, 1);
  const parsedLimit = Math.max(limit || 10, 1);

  const { where: baseWhere, orderBy, take, skip, select } = buildQueryOptions({
    entityName: 'insurerdiscount',
    filters,
    sortBy,
    sortOrder,
    searchTerm,
    page: parsedPage,
    limit: dropdown ? 50 : parsedLimit,
    dropdown,
  });

  const { productId, policyTypeId, ...cleanWhere } = baseWhere as any;

  const where: any = {
    ...cleanWhere,
    deleted: false,
  };

  if (filters.productId || filters.policyTypeId) {
    where.mappings = {
      some: {
        ...(filters.productId && { internalProductId: filters.productId }),
        ...(filters.policyTypeId && { internalPolicyTypeId: filters.policyTypeId }),
      },
    };
  }

  // ✅ Build query dynamically but ensure consistent structure
  const queryOptions: any = {
    where,
    orderBy,
    skip,
    take,
  };

  if (dropdown) {
    queryOptions.select = select; // only specific fields
  } else {
    queryOptions.include = { mappings: true }; // full object with relation
  }

  const [items, total] = await this.prisma.$transaction([
    this.prisma.insurerDiscount.findMany(queryOptions),
    this.prisma.insurerDiscount.count({ where }),
  ]);

  return {
    items,
    total,
    currentPage: dropdown ? 0 : parsedPage,
    totalPages: dropdown ? 0 : Math.ceil(total / parsedLimit),
  };
}


  async updateInsurerDiscount(id: string, dto: UpdateInsurerDiscountDto) {
    const existing = await this.prisma.insurerDiscount.findFirst({
      where: { id, deleted: false },
    });

    if (!existing) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: `Discount with ID ${id} not found`,
      });
    }

    if (dto.name && dto.name !== existing.name) {
      const duplicate = await this.prisma.insurerDiscount.findFirst({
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

    return this.prisma.insurerDiscount.update({
      where: { id },
      data: {
        name: dto.name ?? existing.name,
        active: dto.active ?? existing.active,
        updatedAt: new Date(),
      },
    });
  }

  async deleteInsurerDiscount(ids: string[] | string) {
    const idArray = Array.isArray(ids) ? ids : [ids];

    const existing = await this.prisma.insurerDiscount.findMany({
      where: { id: { in: idArray }, deleted: false },
    });

    const foundIds = existing.map((e) => e.id);
    const notFoundIds = idArray.filter((id) => !foundIds.includes(id));

    if (notFoundIds.length > 0) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: `Discounts not found: ${notFoundIds.join(', ')}`,
      });
    }

    const result = await this.prisma.$transaction(async (tx) => {
      const discountUpdate = await tx.insurerDiscount.updateMany({
        where: { id: { in: foundIds } },
        data: { deleted: true },
      });

      const mappingDelete = await tx.insurerDiscountMap.deleteMany({
        where: { insurerDiscountId: { in: foundIds } },
      });

      return {
        discountsDeleted: discountUpdate.count,
        mappingsDeleted: mappingDelete.count,
      };
    });

    return {
      message: 'Deleted successfully',
      ...result,
    };
  }
}
