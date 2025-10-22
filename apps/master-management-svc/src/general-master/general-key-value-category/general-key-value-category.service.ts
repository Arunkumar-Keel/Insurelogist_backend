import { Injectable } from '@nestjs/common';
import { generateIplId } from '@app/shared/utils/iplIdGenerator';
import { RpcException } from '@nestjs/microservices';
import { UpdateGeneralKeyValueCategoryDto, CreateGeneralKeyValueCategoryDto } from './dto/general-key-value-category.dto';
import { PrismaService } from '../../prisma/prisma.service';
import { status } from '@grpc/grpc-js';
import { buildQueryOptions } from '@app/shared/utils/query-utils';

@Injectable()
export class GeneralKeyValueCategoryService {
  constructor(
    private readonly prisma: PrismaService
  ) { }

  async createGeneralKeyValueCategory(dto: CreateGeneralKeyValueCategoryDto) {
    try {
      return await this.prisma.$transaction(async (tx) => {
        const iplIdFormat = await generateIplId({
          prefixSource: dto.categoryName,
          model: tx.generalKeyValueCategory,
          fieldName: 'iplIdFormat',
        });

        const newCategory = await tx.generalKeyValueCategory.create({
          data: {
            categoryName: dto.categoryName,
            iplIdFormat,
            description: dto.description,
            active: dto.active ?? true,
          },
        });

        //  Validate parent
        if (dto.parentId) {
          if (dto.parentId === newCategory.id) {
            throw new RpcException({
              code: status.INVALID_ARGUMENT,
              message: 'A category cannot be its own parent.',
            });
          }

          const parentExists = await tx.generalKeyValueCategory.findFirst({
            where: { id: dto.parentId, deleted: false },
          });

          if (!parentExists) {
            throw new RpcException({
              code: status.NOT_FOUND,
              message: `Parent category not found for ID ${dto.parentId}`,
            });
          }

          // Prevent circular reference using recursive CTE
          const result = await tx.$queryRawUnsafe<{ exists: boolean }[]>(`
  WITH RECURSIVE descendants AS (
    SELECT "child_category_id"
    FROM "general_category_relation"
    WHERE "parent_category_id" = '${newCategory.id}'
    UNION
    SELECT gcr."child_category_id"
    FROM "general_category_relation" gcr
    INNER JOIN descendants d ON gcr."parent_category_id" = d."child_category_id"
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

          //  Create relation if valid
          await tx.generalCategoryRelation.create({
            data: {
              childCategoryId: newCategory.id,
              parentCategoryId: dto.parentId,
              active: true,
            },
          });
        }

        return newCategory;
      });
    } catch (err: any) {
      if (err.code === 'P2002') {
        throw new RpcException({
          code: status.ALREADY_EXISTS,
          message: `General Key Value Category with this ${err.meta?.target?.join(', ')} already exists`,
        });
      }

      throw new RpcException({
        code: status.INTERNAL,
        message: err.message || 'Internal server error',
      });
    }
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

  async listGeneralKeyValueCategory(pagination: {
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

    // Extract parentId from filters if present
    const { parentId, ...otherFilters } = filters;

    const { where, orderBy, take, skip, select } = buildQueryOptions({
      entityName: 'keyValueCategory',
      filters: otherFilters,
      sortBy,
      sortOrder,
      searchTerm,
      page,
      limit,
      dropdown,
    });

    // Build base query
    const query: any = {
      where,
      orderBy
    };

    // Handle parentId filtering through relations
    if (parentId) {
      query.where = {
        ...query.where,
        childRelations: {
          some: {
            parentCategoryId: parentId,
            active: true
          }
        }
      };
    }

    // For dropdown mode - minimal data
    if (dropdown) {
      if (select) {
        query.select = select;
      }
    } else {
      // For full list - include relations
      query.include = {
        childRelations: {
          where: { active: true },
          select: {
            id: true,
            parentCategoryId: true,
            parentCategory: {
              select: {
                id: true,
                categoryName: true,
                description: true,
                active: true,
                iplIdFormat: true,
              }
            }
          }
        },
        parentRelations: {
          where: { active: true },
          select: {
            id: true,
            childCategoryId: true,
            childCategory: {
              select: {
                id: true,
                categoryName: true,
                description: true,
                active: true,
                iplIdFormat: true,
              }
            }
          }
        }
      };

      if (take) query.take = take;
      if (skip) query.skip = skip;
    }

    const [items, total] = await this.prisma.$transaction([
      this.prisma.generalKeyValueCategory.findMany(query),
      this.prisma.generalKeyValueCategory.count({ where: query.where }),
    ]);

    // Transform the response
    const transformedItems = items.map((item: any) => {
      // For dropdown, return as-is
      if (dropdown) {
        return item;
      }

      // For full list, transform to include parent and children
      const parent = item.childRelations?.[0]?.parentCategory || null;
      const children = item.parentRelations?.map((rel: any) => rel.childCategory) || [];

      // Remove relation arrays
      const { childRelations, parentRelations, ...rest } = item;

      return {
        ...rest,
        parentId: parent?.id || null,
        parent: parent || null,  // Add parent object here
      };
    });

    const totalPages = limit > 0 ? Math.ceil(total / limit) : 0;

    return {
      items: transformedItems,
      total,
      page: dropdown ? 0 : page,
      limit: dropdown ? items.length : limit,
      totalPages: dropdown ? 0 : totalPages,
    };
  }


  async updateGeneralKeyValueCategory(id: string, dto: UpdateGeneralKeyValueCategoryDto) {
    try {
      return await this.prisma.$transaction(async (tx) => {
        const existingCategory = await tx.generalKeyValueCategory.findFirst({
          where: { id, deleted: false },
        });

        if (!existingCategory) {
          throw new RpcException({
            code: status.NOT_FOUND,
            message: `General Key Value Category not found for ID ${id}`,
          });
        }

        if (dto.parentId) {
          if (dto.parentId === id) {
            throw new RpcException({
              code: status.INVALID_ARGUMENT,
              message: 'A category cannot be its own parent.',
            });
          }

          const parentExists = await tx.generalKeyValueCategory.findFirst({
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
            FROM "general_category_relation"
            WHERE "parent_category_id" = '${id}'
            UNION
            SELECT gcr."child_category_id"
            FROM "general_category_relation" gcr
            INNER JOIN descendants d ON gcr."parent_category_id" = d."child_category_id"
          )
          SELECT EXISTS (
            SELECT 1 FROM descendants WHERE "child_category_id" = '${dto.parentId}'
          ) AS "exists";
        `);

          if (result[0]?.exists) {
            throw new RpcException({
              code: status.INVALID_ARGUMENT,
              message: 'Circular relationship detected. The new parent is already a descendant of this category.',
            });
          }

          const existingRelation = await tx.generalCategoryRelation.findFirst({
            where: { childCategoryId: id, active: true },
          });

          if (existingRelation) {
            await tx.generalCategoryRelation.update({
              where: { id: existingRelation.id },
              data: { parentCategoryId: dto.parentId },
            });
          } else {
            await tx.generalCategoryRelation.create({
              data: {
                childCategoryId: id,
                parentCategoryId: dto.parentId,
                active: true,
              },
            });
          }
        }

        const updatedCategory = await tx.generalKeyValueCategory.update({
          where: { id },
          data: {
            categoryName: dto.categoryName ?? existingCategory.categoryName,
            description: dto.description ?? existingCategory.description,
            active: dto.active ?? existingCategory.active,
          },
        });

        return updatedCategory;
      });
    } catch (err: any) {
      if (err.code === 'P2002') {
        throw new RpcException({
          code: status.ALREADY_EXISTS,
          message: `General Key Value Category with this ${err.meta?.target?.join(', ')} already exists`,
        });
      }

      throw new RpcException({
        code: status.INTERNAL,
        message: err.message || 'Internal server error',
      });
    }
  }


  async deleteGeneralkeyValueCategory(ids: string[] | string) {
    const idArray = Array.isArray(ids) ? ids : [ids];

    const existingCategory = await this.prisma.generalKeyValueCategory.findMany({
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

    // Check if any of these categories have mapped GeneralKeyValueStore entries
    const mappedStores = await this.prisma.generalKeyValueStore.findMany({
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
    await this.prisma.generalKeyValueCategory.updateMany({
      where: { id: { in: foundIds } },
      data: { deleted: true, updatedAt: new Date() },
    });

    return { message: 'Deleted successfully' };
  }

}