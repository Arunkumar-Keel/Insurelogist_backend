import { Injectable } from '@nestjs/common';
import { generateIplId } from '@app/shared/utils/iplIdGenerator';
import { RpcException } from '@nestjs/microservices';
import { Status } from '@grpc/grpc-js/build/src/constants';
import { UpdateGeneralKeyValueCategoryDto, CreateGeneralKeyValueCategoryDto } from './dto/general-key-value-category.dto';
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
    const categories = await this.prisma.generalKeyValueCategory.findMany({
      where: { deleted: false },
    });

    // Don't throw error if no categories found - return empty array
    return { items: categories };
  }

  async getGeneralKeyValueCategory(id: string) {
    const category = await this.prisma.generalKeyValueCategory.findUnique({
      where: { id, deleted: false },
    });
    
    if (!category) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: `General Key Value Category with ID ${id} not found`,
      });
    }
    
    return category;
  }

  async listGeneralKeyValueCategory(
    page: number = 1,
    limit: number = 10,
    filters: Record<string, any> = {}
  ) {
    const skip = (page - 1) * limit;

    const where: any = { deleted: false };

    if (filters.categoryName) {
      where.categoryName = { contains: filters.categoryName, mode: 'insensitive' };
    }
    if (filters.active !== undefined) {
      where.active = filters.active;
    }
    if (filters.description) {
      where.description = { contains: filters.description, mode: 'insensitive' };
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

    return { 
      items, 
      totalItems: total,
      currentPage: page,
      totalPages: Math.ceil(total / limit)
    };
  }

  async updateGeneralKeyValueCategory(id: string, dto: UpdateGeneralKeyValueCategoryDto) {
    const existing = await this.prisma.generalKeyValueCategory.findUnique({
      where: { id, deleted: false },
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
        const duplicate = await this.prisma.generalKeyValueCategory.findFirst({
          where: { 
            categoryName: dto.categoryName,
            deleted: false,
            NOT: { id },
          },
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
      // Handle unique constraint violation
      if (err.code === 'P2002') {
        throw new RpcException({
          code: status.ALREADY_EXISTS,
          message: `Category name "${dto.categoryName}" already exists`,
        });
      }

      // fallback for unexpected errors
      throw new RpcException({
        code: status.INTERNAL,
        message: err.message || 'Internal server error',
      });
    }
  }

  async deleteGeneralkeyValueCategory(id: string) {
    const existingCategory = await this.prisma.generalKeyValueCategory.findUnique({
      where: { id, deleted: false },
    });

    if (!existingCategory) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: `General Key Value Category with ID ${id} not found`,
      });
    }

    // Soft delete instead of hard delete
    await this.prisma.generalKeyValueCategory.update({
      where: { id },
      data: { deleted: true },
    });

    return { message: `General Key Value Category with ID ${id} deleted successfully` };
  }
}