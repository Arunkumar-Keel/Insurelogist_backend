import { Injectable } from '@nestjs/common';
import { RpcException } from '@nestjs/microservices';
import { status } from '@grpc/grpc-js';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateInsurerKeyValueCategoryDto, UpdateInsurerKeyValueCategoryDto } from '../model/dtos/insurer-key-value-cat.dto';
import { handlePrismaError } from '@app/shared/helpers/prisma-error.helper';

@Injectable()
export class InsurerKeyValueCategoryService {
  constructor(private readonly prisma: PrismaService) {}

  async createCategory(dto: CreateInsurerKeyValueCategoryDto) {
    try {
      return await this.prisma.$transaction(async (tx) => {
        const newCategory = await tx.insurerKeyValueCategory.create({
          data: {
            gInsurerId: dto.gInsurerId,
            categoryName: dto.categoryName,
            description: dto.description,
            isActive: dto.isActive ?? true,
            isDeleted: false,
            createdBy: dto.createdBy,
          },
        });

        if (dto.parentCategoryId) {
          if (dto.parentCategoryId === newCategory.id) {
            throw new RpcException({
              code: status.INVALID_ARGUMENT,
              message: 'A category cannot be its own parent.',
            });
          }

          const parentExists = await tx.insurerKeyValueCategory.findFirst({
            where: { id: dto.parentCategoryId, isDeleted: false },
          });
          if (!parentExists) {
            throw new RpcException({
              code: status.NOT_FOUND,
              message: `Parent category not found for ID ${dto.parentCategoryId}`,
            });
          }

          const result = await tx.$queryRawUnsafe<{ exists: boolean }[]>(`
            WITH RECURSIVE descendants AS (
              SELECT "child_category_id"
              FROM "motor_category_relation"
              WHERE "parent_category_id" = '${newCategory.id}'
              UNION
              SELECT icr."child_category_id"
              FROM "motor_category_relation" icr
              INNER JOIN descendants d ON icr."parent_category_id" = d."child_category_id"
            )
            SELECT EXISTS (
              SELECT 1 FROM descendants WHERE "child_category_id" = '${dto.parentCategoryId}'
            ) AS "exists";
          `);

          if (result[0]?.exists) {
            throw new RpcException({
              code: status.INVALID_ARGUMENT,
              message: 'Circular relationship detected. Parent cannot be a descendant of this category.',
            });
          }

          await tx.insurerCategoryRelation.create({
            data: {
              childCategoryId: newCategory.id,
              parentCategoryId: dto.parentCategoryId,
              isActive: true,
            },
          });
        }

        return newCategory;
      });
    } catch (err: any) {
      handlePrismaError(err, 'Insurer Key Value Category');
    }
  }

  async getCategory(id: string) {
    const category = await this.prisma.insurerKeyValueCategory.findUnique({
      where: { id, isDeleted: false },
    });
    
    if (!category) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: `Category with ID ${id} not found`,
      });
    }
    
    return category;
  }

  async updateCategory(dto: UpdateInsurerKeyValueCategoryDto & { id: string }) {
    const { id, parentCategoryId, ...updateData } = dto;

    try {
      return await this.prisma.$transaction(async (tx) => {
        const existingCategory = await tx.insurerKeyValueCategory.findFirst({
          where: { id, isDeleted: false },
        });
        
        if (!existingCategory) {
          throw new RpcException({
            code: status.NOT_FOUND,
            message: `Category with ID ${id} not found`,
          });
        }

        if (parentCategoryId) {
          if (parentCategoryId === id) {
            throw new RpcException({
              code: status.INVALID_ARGUMENT,
              message: 'A category cannot be its own parent.',
            });
          }

          const parentExists = await tx.insurerKeyValueCategory.findFirst({
            where: { id: parentCategoryId, isDeleted: false },
          });
          
          if (!parentExists) {
            throw new RpcException({
              code: status.NOT_FOUND,
              message: `Parent category not found for ID ${parentCategoryId}`,
            });
          }

          const result = await tx.$queryRawUnsafe<{ exists: boolean }[]>(`
            WITH RECURSIVE descendants AS (
              SELECT "child_category_id"
              FROM "motor_category_relation"
              WHERE "parent_category_id" = '${id}'
              UNION
              SELECT icr."child_category_id"
              FROM "motor_category_relation" icr
              INNER JOIN descendants d ON icr."parent_category_id" = d."child_category_id"
            )
            SELECT EXISTS (
              SELECT 1 FROM descendants WHERE "child_category_id" = '${parentCategoryId}'
            ) AS "exists";
          `);

          if (result[0]?.exists) {
            throw new RpcException({
              code: status.INVALID_ARGUMENT,
              message: 'Circular relationship detected. The new parent is already a descendant of this category.',
            });
          }

          const existingRelation = await tx.insurerCategoryRelation.findFirst({
            where: { childCategoryId: id, isActive: true },
          });

          if (existingRelation) {
            await tx.insurerCategoryRelation.update({
              where: { id: existingRelation.id },
              data: { parentCategoryId },
            });
          } else {
            await tx.insurerCategoryRelation.create({
              data: {
                childCategoryId: id,
                parentCategoryId,
                isActive: true,
              },
            });
          }
        }

        const updatedCategory = await tx.insurerKeyValueCategory.update({
          where: { id },
          data: {
            gInsurerId: updateData.gInsurerId,
            categoryName: updateData.categoryName,
            description: updateData.description,
            isActive: updateData.isActive,
            updatedBy: updateData.updatedBy,
          },
        });

        return updatedCategory;
      });
    } catch (err: any) {
      handlePrismaError(err, 'Insurer Key Value Category');
    }
  }

  async listCategories(filters: {
    page: number;
    limit: number;
    searchTerm?: string;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
    active?: boolean;
    dropdown?: boolean;
  }) {
    try {
      const {
        page,
        limit,
        searchTerm,
        sortBy = 'createdAt',
        sortOrder = 'desc',
        active,
        dropdown = false,
      } = filters;
      
      const skip = (page - 1) * limit;
      const allowedSortFields = ['categoryName', 'createdAt', 'updatedAt'];
      const orderField = allowedSortFields.includes(sortBy) ? sortBy : 'createdAt';
      const orderDirection = sortOrder === 'asc' ? 'asc' : 'desc';

      const where: any = { isDeleted: false };

      if (active !== undefined) where.isActive = active;
      if (searchTerm) {
        where.OR = [
          { categoryName: { contains: searchTerm, mode: 'insensitive' } },
          { description: { contains: searchTerm, mode: 'insensitive' } },
        ];
      }

      const selectFields = dropdown
        ? {
            id: true,
            categoryName: true,
            description: true,
          }
        : undefined;

      const [items, totalItems] = await Promise.all([
        this.prisma.insurerKeyValueCategory.findMany({
          skip,
          take: limit,
          where,
          orderBy: { [orderField]: orderDirection },
          select: selectFields,
        }),
        this.prisma.insurerKeyValueCategory.count({ where }),
      ]);

      return { items, totalItems };
    } catch (error) {
      throw new RpcException({
        code: status.INTERNAL,
        message: `Failed to list categories: ${error.message}`,
      });
    }
  }

  async deleteCategory(ids: string[]) {
    const existingCategories = await this.prisma.insurerKeyValueCategory.findMany({
      where: {
        id: { in: ids },
        isDeleted: false,
      },
    });

    const foundIds = existingCategories.map((cat) => cat.id);
    const notFoundIds = ids.filter((id) => !foundIds.includes(id));

    if (notFoundIds.length > 0) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: `Category(ies) with ID(s) ${notFoundIds.join(', ')} not found or already deleted`,
      });
    }

    const mappedStores = await this.prisma.insurerKeyValueStore.findMany({
      where: {
        categoryId: { in: foundIds },
        isDeleted: false,
      },
      select: { categoryId: true },
    });

    if (mappedStores.length > 0) {
      const mappedIds = [...new Set(mappedStores.map((s) => s.categoryId))];
      throw new RpcException({
        code: status.FAILED_PRECONDITION,
        message: `Cannot delete categories with ID(s) ${mappedIds.join(', ')} because they have mapped key-value store entries`,
      });
    }

    try {
      await this.prisma.insurerKeyValueCategory.updateMany({
        where: { id: { in: foundIds } },
        data: { 
          isDeleted: true, 
          deletedAt: new Date() 
        },
      });

      return { deleted: foundIds.length, ids: foundIds };
    } catch (error) {
      throw new RpcException({
        code: status.INTERNAL,
        message: `Failed to delete categories: ${error.message}`,
      });
    }
  }
}