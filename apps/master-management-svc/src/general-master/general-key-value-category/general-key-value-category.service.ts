import { Injectable, NotFoundException } from '@nestjs/common';
import { generateIplId } from '@app/shared/utils/iplIdGenerator';
import { RpcException } from '@nestjs/microservices';
import { Status } from '@grpc/grpc-js/build/src/constants';
import { UpdateGeneralKeyValueCategoryDto,CreateGeneralKeyValueCategoryDto } from '../../motor-master/dtos/general-key-value-category';
import { PrismaService } from '../../prisma/prisma.service';
import { status } from '@grpc/grpc-js';

@Injectable()
export class GeneralKeyValueCategoryService {
   constructor(
            private readonly prisma: PrismaService
          ) { }
async createGeneralKeyValueCategory(dto: CreateGeneralKeyValueCategoryDto) {
    try {
      // Generate the auto-increment ID dynamically
      const iplIdFormat = await generateIplId({
        prefixSource: dto.categoryName,
        model: this.prisma.generalKeyValueCategory,
        fieldName: 'iplIdFormat',
      });

      return await this.prisma.generalKeyValueCategory.create({
        data: {
          categoryName: dto.categoryName,
          iplIdFormat,
          description: dto.description,
          active: dto.active ?? true,
        },
      });
    } catch (err: any) {
      if (err.code === 'P2002') {
        // Unique constraint error
        throw new RpcException({
          code: Status.ALREADY_EXISTS,
          message: `General Key Value Category with this ${err.meta?.target?.join(', ')} already exists`,
        });
      }

      // fallback for unknown errors
      throw new RpcException({
        code: status.INTERNAL,
        message: err.message || 'Internal server error',
      });
    }
  }



  async listGeneralKeyValueCategoryAll() {
    const category = await this.prisma.generalKeyValueCategory.findMany();

    if (category.length === 0) throw new NotFoundException('No category key value found');

    return { items: category };
  }

  async getGeneralKeyValueCategory(id: string) {
    const category = await this.prisma.generalKeyValueCategory.findUnique({
      where: { id },
    });
    if (!category) throw new NotFoundException(`General Key Value Category with ID ${id} not found`);
    return category;
  }
  async listGeneralKeyValueCategory(
    page: number,
    limit: number,
    filters: Record<string, any>
  ) {
    const skip = (page - 1) * limit;

    const where: any = { deleted: false, ...filters };

    if (filters.categoryName) {
      where.categoryName = { contains: filters.categoryName, mode: 'insensitive' };
    }

    const [items, total] = await this.prisma.$transaction([
      this.prisma.generalKeyValueCategory.findMany({
        skip,
        take: limit,
        where,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.generalKeyValueCategory.count({ where }),
    ]);

    return { items, total, page, limit };
  }
  async updateGeneralKeyValueCategory(id: string, dto: UpdateGeneralKeyValueCategoryDto) {
    const existing = await this.prisma.generalKeyValueCategory.findUnique({
      where: { id },
    });

    if (!existing) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: `General Key Value Category with ID ${id} not found`,
      });
    }

    try {
      // Check for duplicate categoryName if it's changing
      if (dto.categoryName && dto.categoryName !== existing.categoryName) {
        const duplicate = await this.prisma.generalKeyValueCategory.findUnique({
          where: { categoryName: dto.categoryName },
        });
        if (duplicate) {
          throw new RpcException({
            code: status.ALREADY_EXISTS,
            message: `Category name "${dto.categoryName}" already exists`,
          });
        }
      }

      return await this.prisma.generalKeyValueCategory.update({
        where: { id },
        data: {
          categoryName: dto.categoryName ?? existing.categoryName,
          iplIdFormat: dto.iplIdFormat ?? existing.iplIdFormat,
          description: dto.description ?? existing.description,
          active: dto.active ?? existing.active,
        },
      });
    } catch (err: any) {
      // fallback for unexpected errors
      throw new RpcException({
        code: status.INTERNAL,
        message: err.message || 'Internal server error',
      });
    }
  }

  async deleteGeneralkeyValueCategory(id: string) {

    const existingGeneralKeyValueCategory = await this.prisma.generalKeyValueCategory.findUnique({
      where: { id },
    });

    if (!existingGeneralKeyValueCategory) throw new NotFoundException(`General Key Value Category with ID ${id} not found`);

    await this.prisma.generalKeyValueCategory.delete({
      where: { id },
    });

    return { message: `General Key Value Category with ID ${id} deleted successfully` };
  }

}
