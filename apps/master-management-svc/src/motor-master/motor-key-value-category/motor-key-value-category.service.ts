import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateKeyValueCategoryDto, UpdateKeyValueCategoryDto } from './dto/motor-key-value-category.dto';
import { RpcException } from '@nestjs/microservices';
import { status } from '@grpc/grpc-js';
import { buildQueryOptions } from '@app/shared/utils/query-utils';
import { RepositoryService } from '@app/shared/repositories/prisma.respository';
import { ResponseMessages } from '@app/shared/utils/response-messages';
import { MotorCategoryRelation, MotorKeyValueCategory } from './interface/motor-key-value-category.interface';

@Injectable()
export class MotorKeyValueCategoryService {
  private readonly repo: RepositoryService;

  constructor(private readonly prisma: PrismaService) {
    this.repo = new RepositoryService(prisma);
  }


  async createCategory(dto: CreateKeyValueCategoryDto): Promise<MotorKeyValueCategory> {
    const existingCategory = await this.repo.findFirst<MotorKeyValueCategory>(
      'motorKeyValueCategory',
      { categoryName: dto.categoryName, isDeleted: false }
    );

    if (existingCategory) {
      throw new RpcException({
        code: status.ALREADY_EXISTS,
        message: `Category '${dto.categoryName}' already exists.`,
        details: ResponseMessages.CATEGORY.ALREADY_EXISTS,
      });
    }

    const newCategory = await this.repo.create<MotorKeyValueCategory, Partial<MotorKeyValueCategory>>(
      'motorKeyValueCategory',
      {
        categoryName: dto.categoryName,
        code:dto.code,
        description: dto.description,
        isActive: dto.isActive ?? true,
      }
    );

    if (dto.parentCategoryId) {
      if (dto.parentCategoryId === newCategory.id) {
        throw new RpcException({
          code: status.INVALID_ARGUMENT,
          message: ResponseMessages.CATEGORY.SELF_PARENT,
          details: 'Cannot set category as its own parent',
        });
      }

      const parentExists = await this.repo.findFirst<MotorKeyValueCategory>(
        'motorKeyValueCategory',
        { id: dto.parentCategoryId, isDeleted: false }
      );

      if (!parentExists) {
        throw new RpcException({
          code: status.NOT_FOUND,
          message: ResponseMessages.CATEGORY.PARENT_NOT_FOUND,
          details: 'Parent category not found',
        });
      }

      const descendants: string[] = [];
      const queue: string[] = [newCategory.id];

      while (queue.length > 0) {
        const currentId = queue.shift()!;
        const children = await this.repo.findAll<MotorCategoryRelation>(
          'motorCategoryRelation',
          { where: { parentCategoryId: currentId, isActive: true } }
        );

        for (const child of children) {
          if (!descendants.includes(child.childCategoryId)) {
            descendants.push(child.childCategoryId);
            queue.push(child.childCategoryId);
          }
        }
      }

      if (descendants.includes(dto.parentCategoryId)) {
        throw new RpcException({
          code: status.INVALID_ARGUMENT,
          message: ResponseMessages.CATEGORY.CIRCULAR_RELATION,
          details: 'Circular relationship detected',
        });
      }

      await this.repo.create<MotorCategoryRelation, Partial<MotorCategoryRelation>>(
        'motorCategoryRelation',
        {
          childCategoryId: newCategory.id,
          parentCategoryId: dto.parentCategoryId,
          isActive: true,
        }
      );
    }

    return newCategory;
  }


  async getCategoryKeyValue(id: string) {
    const category = await this.repo.findFirst<MotorKeyValueCategory>(
      'motorKeyValueCategory',
      { id, isDeleted: false }
    );

    if (!category) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: `Category Key Value with ID ${id} not found`,
      });
    }

    const childRelations = await this.repo.findAll<MotorCategoryRelation>(
      'motorCategoryRelation',
      {
        where: {
          childCategoryId: id,
          isActive: true,
          isDeleted: false,
        },
      }
    );
    let parentCategory: MotorKeyValueCategory | null = null;

    if (childRelations.length > 0) {
      const validRelation = childRelations.find(
        (cr) => cr.parentCategoryId !== id
      );

      if (validRelation) {
        parentCategory = await this.repo.findFirst<MotorKeyValueCategory>(
          'motorKeyValueCategory',
          { id: validRelation.parentCategoryId, isDeleted: false }
        );
      }
    }
    return {
      id: category.id,
      categoryName: category.categoryName,
      description: category.description,
      code:category.code,
      isActive: category.isActive,
      isDeleted: category.isDeleted,
      createdAt: category.createdAt?.toISOString?.() || '',
      updatedAt: category.updatedAt?.toISOString?.() || '',
      parentCategoryId: parentCategory?.id || null,
      parentCategory: parentCategory
        ? {
          id: parentCategory.id,
          categoryName: parentCategory.categoryName,
        }
        : null,
    };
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

    const { parentCategoryId, ...childFilters } = filters;
    let childIds: string[] | undefined;

    if (parentCategoryId) {
      const parentRelations = await this.repo.findAll<MotorCategoryRelation>(
        'motorCategoryRelation',
        {
          where: {
            parentCategoryId,
            isActive: true,
            isDeleted: false,
          },
        }
      );

      childIds = parentRelations.map(r => r.childCategoryId);
      if (childIds.length === 0) {
        return { items: [], total: 0, currentPage: page, totalPages: 0, limit };
      }
    }

    const { where, orderBy, take, skip, select } = buildQueryOptions({
      entityName: 'MotorKeyValueCategory',
      filters: childFilters,
      searchTerm,
      sortBy,
      sortOrder,
      page,
      limit,
      dropdown,
      deletedField: 'isDeleted',
    });

    where.isDeleted = false;
    if (childIds) where.id = { in: childIds };

    const query: any = { where, orderBy };
    if (select) query.select = select;
    if (!dropdown) {
      if (take) query.take = take;
      if (skip) query.skip = skip;
    }

    const [items, total] = await Promise.all([
      this.repo.findAll<MotorKeyValueCategory>('motorKeyValueCategory', query),
      this.repo.count<MotorKeyValueCategory>('motorKeyValueCategory', where),
    ]);

    if (dropdown) {
      const simplified = items.map(i => ({
        id: i.id,
        categoryName: i.categoryName,
      }));

      return {
        items: simplified,
        total,
        currentPage: page,
        totalPages: Math.ceil(total / limit),
        limit,
      };
    }

    const parentRelations = await this.repo.findAll<MotorCategoryRelation>(
      'motorCategoryRelation',
      {
        where: {
          childCategoryId: { in: items.map(i => i.id) },
          isActive: true,
          isDeleted: false,
        },
      }
    );

    const parentIds = parentRelations.map(r => r.parentCategoryId);

    const parentCategories = parentIds.length
      ? await this.repo.findAll<MotorKeyValueCategory>('motorKeyValueCategory', {
        where: { id: { in: parentIds }, isDeleted: false },
      })
      : [];

    const parentMap = Object.fromEntries(parentCategories.map(p => [p.id, p]));

    const itemsWithParent = items.map(item => {
      const relation = parentRelations.find(r => r.childCategoryId === item.id);
      const parent = relation ? parentMap[relation.parentCategoryId] : null;

      return {
        ...item,
        parentCategoryId: parent?.id || null,
        parentCategory: parent
          ? { id: parent.id, categoryName: parent.categoryName }
          : null,
      };
    });

    return {
      items: itemsWithParent,
      total,
      currentPage: page,
      totalPages: Math.ceil(total / limit),
      limit,
    };
  }




  async updateCategoryKeyValue(id: string, dto: UpdateKeyValueCategoryDto) {
    const existingCategory = await this.repo.findFirst<MotorKeyValueCategory>(
      'motorKeyValueCategory',
      { id, isDeleted: false }
    );

    if (!existingCategory) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: ResponseMessages.CATEGORY.NOT_FOUND,
      });
    }
    if (dto.categoryName) {
      const existingWithName = await this.repo.findFirst<MotorKeyValueCategory>(
        'motorKeyValueCategory',
        {
          categoryName: dto.categoryName,
          isDeleted: false,
          id: { not: id } as any,
        }
      );

      if (existingWithName) {
        throw new RpcException({
          code: status.ALREADY_EXISTS,
          message: ResponseMessages.CATEGORY.ALREADY_EXISTS,
        });
      }
    }

    if (dto.parentCategoryId) {
      if (dto.parentCategoryId === id) {
        throw new RpcException({
          code: status.INVALID_ARGUMENT,
          message: ResponseMessages.CATEGORY.SELF_PARENT,
        });
      }

      const parentExists = await this.repo.findFirst<MotorKeyValueCategory>(
        'motorKeyValueCategory',
        { id: dto.parentCategoryId, isDeleted: false }
      );

      if (!parentExists) {
        throw new RpcException({
          code: status.NOT_FOUND,
          message: ResponseMessages.CATEGORY.PARENT_NOT_FOUND,
        });
      }

      const queue = [id];
      const descendants: string[] = [];
      while (queue.length > 0) {
        const currentId = queue.shift()!;
        const children = await this.repo.findAll<MotorCategoryRelation>(
          'motorCategoryRelation',
          { where: { parentCategoryId: currentId, isActive: true } }
        );
        for (const child of children) {
          if (!descendants.includes(child.childCategoryId)) {
            descendants.push(child.childCategoryId);
            queue.push(child.childCategoryId);
          }
        }
      }

      if (descendants.includes(dto.parentCategoryId)) {
        throw new RpcException({
          code: status.INVALID_ARGUMENT,
          message: ResponseMessages.CATEGORY.CIRCULAR_RELATION,
        });
      }

      const existingRelation = await this.repo.findFirst<MotorCategoryRelation>(
        'motorCategoryRelation',
        { childCategoryId: id, isActive: true }
      );

      if (existingRelation) {
        await this.repo.update<MotorCategoryRelation, Partial<MotorCategoryRelation>>(
          'motorCategoryRelation',
          { childCategoryId: existingRelation.childCategoryId, parentCategoryId: existingRelation.parentCategoryId }, // composite key
          { parentCategoryId: dto.parentCategoryId }
        );
      } else {
        await this.repo.create<MotorCategoryRelation, Partial<MotorCategoryRelation>>(
          'motorCategoryRelation',
          { childCategoryId: id, parentCategoryId: dto.parentCategoryId, isActive: true }
        );
      }
    } else {
      const activeRelations = await this.repo.findAll<MotorCategoryRelation>(
        'motorCategoryRelation',
        { where: { childCategoryId: id, isActive: true } }
      );
      for (const relation of activeRelations) {
        await this.repo.update<MotorCategoryRelation, Partial<MotorCategoryRelation>>(
          'motorCategoryRelation',
          { childCategoryId: relation.childCategoryId, parentCategoryId: relation.parentCategoryId },
          { isActive: false }
        );
      }
    }

    const updatedCategory = await this.repo.update<MotorKeyValueCategory, Partial<MotorKeyValueCategory>>(
      'motorKeyValueCategory',
      { id },
      {
        categoryName: dto.categoryName ?? existingCategory.categoryName,
        code:dto.code??existingCategory.code,
        description: dto.description ?? existingCategory.description,
        isActive: typeof dto.isActive === 'boolean' ? dto.isActive : existingCategory.isActive,
        updatedAt: new Date(),
      }
    );

    return updatedCategory;
  }


 async deleteCategorykeyValue(ids: string[] | string) {
  const idArray = Array.isArray(ids) ? ids : [ids];

  const existingCategories = await this.repo.findAll<MotorKeyValueCategory>(
    'motorKeyValueCategory',
    {
      where: {
        id: { in: idArray },
        isDeleted: false,
      },
    }
  );

  if (!existingCategories.length) {
    throw new RpcException({
      code: status.NOT_FOUND,
      message: `No active categories found for the given IDs.`,
      details: 'Categories may already be deleted or invalid IDs provided',
    });
  }

  const foundIds = existingCategories.map(cat => cat.id);
  const notFoundIds = idArray.filter(id => !foundIds.includes(id));

  if (notFoundIds.length > 0) {
    throw new RpcException({
      code: status.NOT_FOUND,
      message: `Categories with IDs ${notFoundIds.join(', ')} not found or already deleted.`,
    });
  }

  const mappedStores = await this.repo.findAll<{ categoryId: string }>(
    'motorKeyValueStore',
    {
      where: {
        categoryId: { in: foundIds },
        isDeleted: false,
      },
      select: { categoryId: true },
    }
  );

  if (mappedStores.length > 0) {
    const mappedIds = [...new Set(mappedStores.map(store => store.categoryId))];
    throw new RpcException({
      code: status.FAILED_PRECONDITION,
      message: `Cannot delete categories with IDs ${mappedIds.join(', ')} — they are linked to key-value stores.`,
    });
  }

  await this.repo.updateMany(
    'motorCategoryRelation',
    {
      OR: [
        { parentCategoryId: { in: foundIds } },
        { childCategoryId: { in: foundIds } },
      ],
    },
    {
      isDeleted: true,
      isActive: false,
      updatedAt: new Date(),
    }
  );

  await this.repo.updateMany(
    'motorKeyValueCategory',
    { id: { in: foundIds } },
    {
      isDeleted: true,
      isActive: false,
      updatedAt: new Date(),
    }
  );

  return {
    message: `Successfully deleted ${foundIds.length} category(ies).`,
    deletedIds: foundIds,
  };
}




}
