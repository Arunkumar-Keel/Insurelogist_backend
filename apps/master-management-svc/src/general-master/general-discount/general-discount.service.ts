import { Injectable } from '@nestjs/common';
import { generateIplId } from '@app/shared/utils/iplIdGenerator';
import { CreateGeneralDiscountDto, UpdateGeneralDiscountDto } from './dto/general-discount.dto';
import { RpcException } from '@nestjs/microservices';
import { status } from '@grpc/grpc-js';
import { PrismaService } from '../../prisma/prisma.service';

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

  async listGeneralDiscountAll() {
    const discounts = await this.prisma.generalDiscount.findMany({
      where: { deleted: false },
    });

    // Don't throw error if no discounts found - return empty array
    return { items: discounts };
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

  async listGeneralDiscount(
    page: number = 1,
    limit: number = 10,
    filters: {
      active?: boolean;
      mandatory?: boolean;
      autoApply?: boolean;
      name?: string;
      description?: string;
    } = {}
  ) {
    try {
      const skip = (page - 1) * limit;

      const where: any = { deleted: false };

      if (filters.active !== undefined) {
        where.active = filters.active;
      }
      if (filters.mandatory !== undefined) {
        where.mandatory = filters.mandatory;
      }
      if (filters.autoApply !== undefined) {
        where.autoApply = filters.autoApply;
      }
      if (filters.name) {
        where.name = { contains: filters.name, mode: 'insensitive' };
      }
      if (filters.description) {
        where.description = { contains: filters.description, mode: 'insensitive' };
      }

      // Fetch total count and paginated results in transaction
      const [items, total] = await this.prisma.$transaction([
        this.prisma.generalDiscount.findMany({
          where,
          skip,
          take: limit,
          orderBy: { createdAt: 'desc' },
        }),
        this.prisma.generalDiscount.count({ where }),
      ]);

      return {
        items,  
        totalItems: total,
        currentPage: page,
        totalPages: Math.ceil(total / limit)
      };
    } catch (error: any) {
      throw new RpcException({
        code: status.INTERNAL,
        message: error.message || "Internal server error",
      });
    }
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

  async deleteGeneralDiscount(id: string) {
    const existing = await this.prisma.generalDiscount.findUnique({
      where: { id, deleted: false },
    });

    if (!existing) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: `Discount with ID ${id} not found`,
      });
    }

    // Soft delete instead of hard delete
    await this.prisma.generalDiscount.update({
      where: { id },
      data: { deleted: true },
    });

    return { message: `Discount with ID ${id} deleted successfully` };
  }
}