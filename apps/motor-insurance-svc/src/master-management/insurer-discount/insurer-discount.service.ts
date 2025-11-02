import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { RpcException } from '@nestjs/microservices';
import { status } from '@grpc/grpc-js';
import {
  CreateInsurerDiscountDto,
  UpdateInsurerDiscountDto,
} from './dto/insurer-discount.dto';
import { buildQueryOptions } from '@app/shared/utils/query-utils';
import { DynamicGrpcValidationService } from '../../../../../libs/grpc/dynamic-grpc-validation.service';

@Injectable()
export class InsurerDiscountService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly grpcValidator: DynamicGrpcValidationService,
  ) {}

  async createInsurerDiscount(dto: CreateInsurerDiscountDto) {
    try {
      const insurer = await this.grpcValidator.verify(
        'masters',
        'GetInsurer',
        { id: dto.gInsurerId },
        'insurer master',
        { returnData: true },
      );

      const discount = await this.grpcValidator.verify(
        'masters',
        'GetGeneralDiscount',
        { id: dto.gDiscountId },
        'general discount',
        { returnData: true },
      );

      await this.grpcValidator.verify(
        'masters',
        'GetKeyValueStore',
        { id: dto.gProductId },
        ' general product',
        { returnData: true },
      );

      await this.grpcValidator.verify(
        'masters',
        'GetKeyValueStore',
        { id: dto.gPolicyTypeId },
        'general policy type',
        { returnData: true },
      );

      const result = await this.prisma.$transaction(async (tx) => {
        const create = await tx.insurerDiscount.create({
          data: {
            name: dto.name,
            code: dto.code,
            gInsurerId: dto.gInsurerId,
            gDiscountId: dto.gDiscountId,
            isActive: dto.isActive ?? true,
            createdBy: dto.createdBy,
          },
        });

        await tx.insurerDiscountMap.create({
          data: {
            gProductId: dto.gProductId,
            gPolicyTypeId: dto.gPolicyTypeId,
            iDiscountId: create.id,
            isActive: true,
            createdBy: dto.createdBy,
          },
        });

        return create;
      });

      return {
        ...result,
        gInsurerName: insurer?.companyName || null,
        gDiscountName: discount?.name || null,
      };
    } catch (error: any) {
      if (error.code === 'P2002') {
        throw new RpcException({
          code: status.ALREADY_EXISTS,
          message: 'Duplicate discount name, code, or mapping already exists',
        });
      }
      throw new RpcException({
        code: status.INTERNAL,
        message: error.message || 'Failed to create insurer discount',
      });
    }
  }

  async getInsurerDiscount(id: string) {
    const discount = await this.prisma.insurerDiscount.findFirst({
      where: { id, isDeleted: false },
    });

    if (!discount) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: `Discount with ID ${id} not found`,
      });
    }

    return this.enrichWithNames(discount);
  }

  async listInsurerDiscounts(
    page: number,
    limit: number,
    filters: Record<string, any> = {},
    sortBy = 'createdAt',
    sortOrder: 'asc' | 'desc' = 'desc',
    searchTerm?: string,
    dropdown = false,
  ) {
    const parsedPage = Math.max(page || 1, 1);
    const parsedLimit = Math.max(limit || 10, 1);

    const { where, orderBy, take, skip, select } = buildQueryOptions({
      entityName: 'insurerdiscount',
      filters,
      sortBy,
      sortOrder,
      searchTerm,
      page: parsedPage,
      limit: dropdown ? 50 : parsedLimit,
      dropdown,
    });

    const finalWhere = {
      ...where,
      isDeleted: false,
    };

    const queryOptions: any = {
      where: finalWhere,
      orderBy,
      skip,
      take,
    };

    if (dropdown) queryOptions.select = select;

    const [items, total] = await this.prisma.$transaction([
      this.prisma.insurerDiscount.findMany(queryOptions),
      this.prisma.insurerDiscount.count({ where: finalWhere }),
    ]);

    const enrichedItems = dropdown
      ? items
      : await Promise.all(items.map((item) => this.enrichWithNames(item)));

    return {
      items: enrichedItems,
      total,
      currentPage: dropdown ? 0 : parsedPage,
      totalPages: dropdown ? 0 : Math.ceil(total / parsedLimit),
    };
  }

  async updateInsurerDiscount(id: string, dto: UpdateInsurerDiscountDto) {
    const existing = await this.prisma.insurerDiscount.findFirst({
      where: { id, isDeleted: false },
    });

    if (!existing) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: `Discount with ID ${id} not found`,
      });
    }

    if (dto.gInsurerId) {
      await this.grpcValidator.verify(
        'masters',
        'GetInsurer',
        { id: dto.gInsurerId },
        'insurer master',
        { returnData: true },
      );
    }

    if (dto.gDiscountId) {
      await this.grpcValidator.verify(
        'masters',
        'GetGeneralDiscount',
        { id: dto.gDiscountId },
        'general discount',
        { returnData: true },
      );
    }

    if (dto.gProductId) {
      await this.grpcValidator.verify(
        'masters',
        'GetKeyValueStore',
        { id: dto.gProductId },
        'product',
        { returnData: true },
      );
    }

    if (dto.gPolicyTypeId) {
      await this.grpcValidator.verify(
        'masters',
        'GetKeyValueStore',
        { id: dto.gPolicyTypeId },
        'policy type',
        { returnData: true },
      );
    }

    if (dto.name && dto.name !== existing.name) {
      const duplicate = await this.prisma.insurerDiscount.findFirst({
        where: { name: dto.name, isDeleted: false, NOT: { id } },
      });
      if (duplicate) {
        throw new RpcException({
          code: status.ALREADY_EXISTS,
          message: `Discount name "${dto.name}" already exists`,
        });
      }
    }

    try {
      const result = await this.prisma.$transaction(async (tx) => {
        // Update insurer discount
        const updated = await tx.insurerDiscount.update({
          where: { id },
          data: {
            name: dto.name ?? existing.name,
            code: dto.code ?? existing.code,
            gInsurerId: dto.gInsurerId ?? existing.gInsurerId,
            gDiscountId: dto.gDiscountId ?? existing.gDiscountId,
            isActive: dto.isActive ?? existing.isActive,
            updatedBy: dto.updatedBy,
            updatedAt: new Date(),
          },
        });

        // Update discount mapping if product or policy type changed
        if (dto.gProductId || dto.gPolicyTypeId) {
          // Get existing mapping
          const existingMap = await tx.insurerDiscountMap.findFirst({
            where: {
              iDiscountId: id,
              isDeleted: false,
            },
          });

          if (existingMap) {
            // Update existing mapping
            await tx.insurerDiscountMap.update({
              where: { id: existingMap.id },
              data: {
                gProductId: dto.gProductId ?? existingMap.gProductId,
                gPolicyTypeId: dto.gPolicyTypeId ?? existingMap.gPolicyTypeId,
                updatedBy: dto.updatedBy,
                updatedAt: new Date(),
              },
            });
          } else if (dto.gProductId && dto.gPolicyTypeId) {
            // Create new mapping if both are provided
            await tx.insurerDiscountMap.create({
              data: {
                gProductId: dto.gProductId,
                gPolicyTypeId: dto.gPolicyTypeId,
                iDiscountId: id,
                isActive: true,
                createdBy: dto.updatedBy,
              },
            });
          }
        }

        return updated;
      });

      return this.enrichWithNames(result);
    } catch (error: any) {
      if (error.code === 'P2002') {
        throw new RpcException({
          code: status.ALREADY_EXISTS,
          message: 'Duplicate discount mapping already exists for the given product and policy type',
        });
      }
      throw new RpcException({
        code: status.INTERNAL,
        message: error.message || 'Failed to update insurer discount',
      });
    }
  }

  async deleteInsurerDiscount(ids: string[] | string, deletedBy?: string) {
    const idArray = Array.isArray(ids) ? ids : [ids];

    const existing = await this.prisma.insurerDiscount.findMany({
      where: { id: { in: idArray }, isDeleted: false },
    });

    const foundIds = existing.map((e) => e.id);
    const notFoundIds = idArray.filter((id) => !foundIds.includes(id));

    if (notFoundIds.length > 0) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: `Discounts not found: ${notFoundIds.join(', ')}`,
      });
    }

    await this.prisma.$transaction(async (tx) => {
      // Soft delete insurer discounts
      await tx.insurerDiscount.updateMany({
        where: { id: { in: foundIds } },
        data: {
          isDeleted: true,
          deletedAt: new Date(),
          deletedBy,
        },
      });

      // Soft delete related discount mappings
      await tx.insurerDiscountMap.updateMany({
        where: {
          iDiscountId: { in: foundIds },
          isDeleted: false,
        },
        data: {
          isDeleted: true,
          deletedAt: new Date(),
          deletedBy,
        },
      });
    });

    return { message: 'Deleted successfully', deletedCount: foundIds.length };
  }

  private async enrichWithNames(discount: any) {
    try {
      const [insurer, generalDiscount] = await Promise.all([
        this.grpcValidator
          .verify(
            'masters',
            'GetInsurer',
            { id: discount.gInsurerId },
            'insurer master',
            { returnData: true },
          )
          .catch(() => null),
        this.grpcValidator
          .verify(
            'masters',
            'GetGeneralDiscount',
            { id: discount.gDiscountId },
            'general discount',
            { returnData: true },
          )
          .catch(() => null),
      ]);

      return {
        ...discount,
        gInsurerName: insurer?.companyName || null,
        gDiscountName: generalDiscount?.name || null,
      };
    } catch (error) {
      return {
        ...discount,
        gInsurerName: null,
        gDiscountName: null,
      };
    }
  }
}