import { Injectable, NotFoundException } from '@nestjs/common';
import { generateIplId } from '@app/shared/utils/iplIdGenerator';
import { CreateGeneralDiscountDto, UpdateGeneralDiscountDto } from './dto/general-discount.dto';
import { RpcException } from '@nestjs/microservices';
import { status } from '@grpc/grpc-js/build/src';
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

      // Step 2: create mapping
      await tx.generalProductDiscountMap.create({
        data: {
          productId: dto.productId,
          iplProductId,
          discountId: discount.id,
          policyTypeId: dto.policyTypeId,
          iplPolicyTypeId: dto.iplPolicyTypeId,
        },
      });

      return discount;
    });
  } catch (error: any) {
    throw new RpcException({
      code: status.INTERNAL,
      message: error.message || 'Internal server error',
    });
  }
}



  async listGeneralDiscountAll() {
    const financer = await this.prisma.generalDiscount.findMany();

    if (financer.length === 0) throw new NotFoundException('No Discount value found');

    return { items: financer };
  }
  async getGeneralDiscount(id: string) {
    const discount = await this.prisma.generalDiscount.findUnique({
      where: { id },
    });
    if (!discount) throw new NotFoundException(`Discount  with ID ${id} not found`);
    return discount;
  }

 async listGeneralDiscount(
  page: number,
  limit: number,
  filters: {
    active?: boolean;
    mandatory?: boolean;
    autoApply?: boolean;
    name?: string;
    description?: string;
  }
) {
  try {
    const skip = (page - 1) * limit;

    const where: any = {};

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

    // Fetch total count
    const total = await this.prisma.generalDiscount.count({ where });

    // Fetch paginated results
    const discounts = await this.prisma.generalDiscount.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
    });

    console.log(discounts, "discounts");

    return {
      items: discounts,  
      total: total,      
    };
  } catch (error: any) {
    throw new RpcException({
      code: status.INTERNAL,
      message: error.message || "Internal server error",
    });
  }
}


  async updateGeneralDiscount(id: string, dto: UpdateGeneralDiscountDto) {
    const existing = await this.prisma.generalDiscount.findUnique({ where: { id } });

    if (!existing) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: `Discount with ID ${id} not found`,
      });
    }

    return this.prisma.generalDiscount.update({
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




  async deleteGeneralDiscount(id: string) {
    const existing = await this.prisma.generalDiscount.findUnique({
      where: { id },
    });

    if (!existing) throw new NotFoundException(`Discount with ID ${id} not found`);

    await this.prisma.generalDiscount.delete({
      where: { id },
    });

    return { message: `Discount with ID ${id} deleted successfully` };
  }



}
