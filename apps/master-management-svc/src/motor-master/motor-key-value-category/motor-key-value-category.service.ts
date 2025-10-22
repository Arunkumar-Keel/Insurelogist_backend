import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateKeyValueCategoryDto, UpdateKeyValueCategoryDto } from './dto/motor-key-value-category.dto';
import { generateIplId } from '@app/shared/utils/iplIdGenerator';
import { RpcException } from '@nestjs/microservices';
import { status } from '@grpc/grpc-js';
import { buildQueryOptions } from '@app/shared/utils/query-utils';
import { handlePrismaError } from '@app/shared/helpers/prisma-error.helper';

@Injectable()
export class MotorKeyValueCategoryService {
   constructor(
      private readonly prisma: PrismaService
    ) { }
  async createCategory(dto: CreateKeyValueCategoryDto) {
    try {
      return await this.prisma.$transaction(async (tx) => {
        const iplIdFormat = await generateIplId({
          prefixSource: dto.categoryName,
          model: tx.motorKeyValueCategory,
          fieldName: 'iplIdFormat',
        });

        const newCategory = await tx.motorKeyValueCategory.create({
          data: {
            categoryName: dto.categoryName,
            iplIdFormat,
            description: dto.description,
            active: dto.active ?? true,
          },
        });

        if (dto.parentId) {
          if (dto.parentId === newCategory.id) {
            throw new RpcException({
              code: status.INVALID_ARGUMENT,
              message: 'A category cannot be its own parent.',
            });
          }

          const parentExists = await tx.motorKeyValueCategory.findFirst({
            where: { id: dto.parentId, deleted: false },
          });

          if (!parentExists) {
            throw new RpcException({
              code: status.NOT_FOUND,
              message: `Parent category not found for ID ${dto.parentId}`,
            });
          }

          const result = await tx.$queryRawUnsafe<{ exists: boolean }[]>(`
            WITH RECURSIVE descendants AS (
              SELECT "child_category_id"
              FROM "motor_category_relation"
              WHERE "parent_category_id" = '${newCategory.id}'
              UNION
              SELECT mcr."child_category_id"
              FROM "motor_category_relation" mcr
              INNER JOIN descendants d 
                ON mcr."parent_category_id" = d."child_category_id"
            )
            SELECT EXISTS (
              SELECT 1 FROM descendants WHERE "child_category_id" = '${dto.parentId}'
            ) AS "exists";
          `);

          if (result[0]?.exists) {
            throw new RpcException({
              code: status.INVALID_ARGUMENT,
              message: 'Circular relationship detected. Parent cannot be a descendant of this category.',
            });
          }

          await tx.motorCategoryRelation.create({
            data: {
              childCategoryId: newCategory.id,
              parentCategoryId: dto.parentId,
              active: true,
            },
          });
        }

        return newCategory;
      });
    } catch (error: any) {
      handlePrismaError(error, 'Motor Key Value Category');
    }
  }

 
 
 
   
 
   async getCategoryKeyValue(id: string) {
     const category = await this.prisma.motorKeyValueCategory.findUnique({
       where: { id ,deleted: false},
     });
     if (!category) throw new NotFoundException(`Category Key Value with ID ${id} not found`);
     return category;
   }
   async listCategoryValue(pagination: {
     page?: number;
     limit?: number;
     filters?: Record<string, any>;
     sortBy?: string;
     sortOrder?: 'asc' | 'desc';
     searchTerm?: string;
     dropdown?: boolean;
   }) {
     const {
       page = 1,
       limit = 10,
       filters = {},
       sortBy = 'createdAt',
       sortOrder = 'desc',
       searchTerm,
       dropdown = false,
     } = pagination;
     
     const { where, orderBy, take, skip, select } = buildQueryOptions({
       entityName: 'MotorkeyValueCategory', 
       filters,
       sortBy,
       sortOrder,
       searchTerm,
       page,
       limit,
       dropdown,
     });
   
     const query: any = { where, orderBy };
   
     if (dropdown && select) {
       query.select = select;
     }
   
     if (!dropdown) {
       if (take) query.take = take;
       if (skip) query.skip = skip;
     }
   
     const [items, total] = await this.prisma.$transaction([
       this.prisma.motorKeyValueCategory.findMany(query),
       this.prisma.motorKeyValueCategory.count({ where }),
     ]);
   
     return {
       items,
       total,
       page: dropdown ? 0 : page, 
       limit: dropdown ? items.length : limit,
     };
   }
  async updateCategoryKeyValue(id: string, dto: UpdateKeyValueCategoryDto) {
  try {
    return await this.prisma.$transaction(async (tx) => {
      // Check if category exists
      const existingCategory = await tx.motorKeyValueCategory.findFirst({
        where: { id, deleted: false },
      });

      if (!existingCategory) {
        throw new RpcException({
          code: status.NOT_FOUND,
          message: `Motor Key Value Category not found for ID ${id}`,
        });
      }

      // Validate and update parent relation
      if (dto.parentId) {
        if (dto.parentId === id) {
          throw new RpcException({
            code: status.INVALID_ARGUMENT,
            message: 'A category cannot be its own parent.',
          });
        }

        const parentExists = await tx.motorKeyValueCategory.findFirst({
          where: { id: dto.parentId, deleted: false },
        });

        if (!parentExists) {
          throw new RpcException({
            code: status.NOT_FOUND,
            message: `Parent category not found for ID ${dto.parentId}`,
          });
        }

        // Prevent circular chain: parent cannot be a descendant of this category
        const result = await tx.$queryRawUnsafe<{ exists: boolean }[]>(`
          WITH RECURSIVE descendants AS (
            SELECT "child_category_id"
            FROM "motor_category_relation"
            WHERE "parent_category_id" = '${id}'
            UNION
            SELECT mcr."child_category_id"
            FROM "motor_category_relation" mcr
            INNER JOIN descendants d ON mcr."parent_category_id" = d."child_category_id"
          )
          SELECT EXISTS (
            SELECT 1 FROM descendants WHERE "child_category_id" = '${dto.parentId}'
          ) AS "exists";
        `);

        if (result[0]?.exists) {
          throw new RpcException({
            code: status.INVALID_ARGUMENT,
            message:
              'Circular relationship detected. The new parent is already a descendant of this category.',
          });
        }

        // Check if a parent relation already exists
        const existingRelation = await tx.motorCategoryRelation.findFirst({
          where: { childCategoryId: id, active: true },
        });

        if (existingRelation) {
          // Update parent relation
          await tx.motorCategoryRelation.update({
            where: { id: existingRelation.id },
            data: { parentCategoryId: dto.parentId },
          });
        } else {
          // Create new parent relation
          await tx.motorCategoryRelation.create({
            data: {
              childCategoryId: id,
              parentCategoryId: dto.parentId,
              active: true,
            },
          });
        }
      } else {
        // If parentId is null or removed, deactivate existing relation
        await tx.motorCategoryRelation.updateMany({
          where: { childCategoryId: id, active: true },
          data: { active: false },
        });
      }

      // Update the category fields
      const updatedCategory = await tx.motorKeyValueCategory.update({
        where: { id },
        data: {
          categoryName: dto.categoryName ?? existingCategory.categoryName,
          description: dto.description ?? existingCategory.description,
          active:
            typeof dto.active === 'boolean'
              ? dto.active
              : existingCategory.active,
        },
      });

      return updatedCategory;
    });
  } catch (error: any) {
    handlePrismaError(error, 'Motor Key Value Category');
  }
}

   async deleteCategorykeyValue(ids: string[] | string) {
     const idArray = Array.isArray(ids) ? ids : [ids];

    const existingCategory = await this.prisma.motorKeyValueCategory.findMany({
      where: {
        id: { in: idArray },
        deleted: false,
      },
    });

    const foundIds = existingCategory.map((cat) => cat.id);
    const notFoundIds = idArray.filter((id) => !foundIds.includes(id));

    if (notFoundIds.length > 0) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: `Key Value Category with IDs ${notFoundIds.join(', ')} not found or already deleted`,
      });
    }

    const mappedStores = await this.prisma.motorKeyValueStore.findMany({
      where: {
        categoryId: { in: foundIds },
        deleted: false,
      },
      select: { categoryId: true },
    });

    if (mappedStores.length > 0) {
      const mappedIds = [...new Set(mappedStores.map((s) => s.categoryId))];
      throw new RpcException({
        code: status.FAILED_PRECONDITION,
        message: `Cannot delete categories with IDs ${mappedIds.join(
          ', '
        )} because they have mapped key-value store`,
      });
    }

    // Soft delete
    await this.prisma.motorKeyValueCategory.updateMany({
      where: { id: { in: foundIds } },
      data: { deleted: true, updatedAt: new Date() },
    });

    return { message: 'Deleted successfully' };
  }

 
 
}
