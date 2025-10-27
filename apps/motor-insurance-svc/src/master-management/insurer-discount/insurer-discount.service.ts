import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { RpcException } from '@nestjs/microservices';
import { status } from '@grpc/grpc-js';
import {
  CreateInsurerDiscountDto,
  UpdateInsurerDiscountDto,
} from './dto/insurer-discount.dto';
import { buildQueryOptions } from '@app/shared/utils/query-utils';

@Injectable()
export class InsurerDiscountService {
  constructor(private readonly prisma: PrismaService) {}

  async createInsurerDiscount(dto: CreateInsurerDiscountDto) {
    try {
      return await this.prisma.insurerDiscount.create({
        data: {
          name: dto.name,
          code: dto.code,
          gInsurerId: dto.gInsurerId,
          gDiscountId: dto.gDiscountId,
          isActive: dto.isActive ?? true,
        },
      });
    } catch (error: any) {
      if (error.code === 'P2002') {
        throw new RpcException({
          code: status.ALREADY_EXISTS,
          message: `Duplicate discount name or code`,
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
      where: { id, isDeleted: false },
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

    return {
      items,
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

    return this.prisma.insurerDiscount.update({
      where: { id },
      data: {
        name: dto.name ?? existing.name,
        code: dto.code ?? existing.code,
        gInsurerId: dto.gInsurerId ?? existing.gInsurerId,
        gDiscountId: dto.gDiscountId ?? existing.gDiscountId,
        isActive: dto.isActive ?? existing.isActive,
        updatedBy: dto.updatedBy ?? existing.updatedBy,
      },
    });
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

    await this.prisma.insurerDiscount.updateMany({
      where: { id: { in: foundIds } },
      data: { isDeleted: true, deletedAt: new Date() },
    });

    return { message: 'Deleted successfully', deletedCount: foundIds.length };
  }
}
