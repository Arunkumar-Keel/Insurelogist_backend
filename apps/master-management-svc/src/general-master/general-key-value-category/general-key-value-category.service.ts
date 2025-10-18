import { Injectable } from '@nestjs/common';
import { generateIplId } from '@app/shared/utils/iplIdGenerator';
import { RpcException } from '@nestjs/microservices';
import { UpdateGeneralKeyValueCategoryDto, CreateGeneralKeyValueCategoryDto } from './dto/general-key-value-category.dto';
import { PrismaService } from '../../prisma/prisma.service';
import { status } from '@grpc/grpc-js';
import { buildQueryOptions } from '@app/shared/utils/query-utils';
import { RepositoryService } from '@app/shared/repositories/prisma.respository';
import { GeneralCategoryRelation, GeneralKeyValueCategory } from './interface/general-key-value-category.interface';
import { ResponseMessages } from '@app/shared/utils/response-messages';
import { ResponseFactory } from '@app/shared';

@Injectable()
export class GeneralKeyValueCategoryService {
    private readonly repo: RepositoryService;

    constructor(private readonly prisma: PrismaService) {
        this.repo = new RepositoryService(prisma);
    }

    async createGeneralKeyValueCategory(dto: CreateGeneralKeyValueCategoryDto) {
        const existingCategory = await this.repo.findFirst<GeneralKeyValueCategory>(
            'generalKeyValueCategory',
            { categoryName: dto.categoryName, isDeleted: false }
        );

        if (existingCategory) {
            return ResponseFactory.conflict(
                ResponseMessages.CATEGORY.ALREADY_EXISTS);
        }
        const newCategory = await this.repo.create<GeneralKeyValueCategory, Partial<GeneralKeyValueCategory>>(
            'generalKeyValueCategory',
            {
                categoryName: dto.categoryName,
                description: dto.description,
                isActive: dto.isActive ?? true,
            }
        );

        if (dto.parentCategoryId) {
            if (dto.parentCategoryId === newCategory.id) {
                return ResponseFactory.conflict(
                    ResponseMessages.CATEGORY.SELF_PARENT
                );
            }

            const parentExists = await this.repo.findFirst<GeneralKeyValueCategory>(
                'generalKeyValueCategory',
                { id: dto.parentCategoryId, isDeleted: false }
            );

            if (!parentExists) {
                return ResponseFactory.notFound(
                    ResponseMessages.CATEGORY.NOT_FOUND);
            }

            const descendants: string[] = [];
            const queue: string[] = [newCategory.id];

            while (queue.length > 0) {
                const currentId = queue.shift()!;
                const children = await this.repo.findAll<GeneralCategoryRelation>(
                    'generalCategoryRelation',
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
                return ResponseFactory.conflict(ResponseMessages.CATEGORY.CIRCULAR_RELATION)
            }
            await this.repo.create<GeneralCategoryRelation, Partial<GeneralCategoryRelation>>(
                'generalCategoryRelation',
                {
                    childCategoryId: newCategory.id,
                    parentCategoryId: dto.parentCategoryId,
                    isActive: true,
                }
            );
        }

        return newCategory
    }



    async getGeneralKeyValueCategory(id: string) {
        const category = await this.repo.findFirst<GeneralKeyValueCategory>(
            'generalKeyValueCategory',
            { id, isDeleted: false }
        );

        if (!category) {
            return ResponseFactory.notFound(
                ResponseMessages.CATEGORY.NOT_FOUND);
        }

        const parentRelation = await this.repo.findFirst<GeneralCategoryRelation>(
            'generalCategoryRelation',
            { childCategoryId: id, isActive: true, isDeleted: false }
        );

        let parentCategory: GeneralKeyValueCategory | null = null;

        if (parentRelation && parentRelation.parentCategoryId !== id) {
            parentCategory = await this.repo.findFirst<GeneralKeyValueCategory>(
                'generalKeyValueCategory',
                { id: parentRelation.parentCategoryId, isDeleted: false }
            );
        }
        const childRelations = await this.repo.findAll<GeneralCategoryRelation>(
            'generalCategoryRelation',
            { where: { parentCategoryId: id, isActive: true, isDeleted: false } }
        );

        const children = await Promise.all(
            childRelations.map((rel) =>
                this.repo.findFirst<GeneralKeyValueCategory>(
                    'generalKeyValueCategory',
                    { id: rel.childCategoryId, isDeleted: false }
                )
            )
        );

        return {
            id: category.id,
            categoryName: category.categoryName,
            description: category.description,
            isActive: category.isActive,
            isDeleted: category.isDeleted,
            createdAt: category.createdAt?.toISOString?.() || '',
            updatedAt: category.updatedAt?.toISOString?.() || '',
            parentCategoryId: parentCategory?.id || null,
            parent: parentCategory
                ? {
                    id: parentCategory.id,
                    categoryName: parentCategory.categoryName,
                }
                : null,
            children: children.map((c) => ({
                id: c?.id,
                categoryName: c?.categoryName,
            })),
        };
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

  const { parentCategoryId, ...otherFilters } = filters;
  let childIds: string[] | undefined;

  if (parentCategoryId) {
    const parentRelations = await this.repo.findAll<GeneralCategoryRelation>(
      'generalCategoryRelation',
      { where: { parentCategoryId, isActive: true, isDeleted: false } }
    );

    childIds = parentRelations.map((r) => r.childCategoryId);
    if (childIds.length === 0) {
      return { items: [], total: 0, page, totalPages: 0, limit };
    }
  }

  const { where, orderBy, take, skip, select } = buildQueryOptions({
    entityName: 'generalKeyValueCategory',
    filters: otherFilters,
    searchTerm,
    sortBy,
    sortOrder,
    page,
    limit,
    dropdown,
    deletedField: 'isDeleted',
  });

  where.isDeleted = false;

  if (childIds) {
    where.id = { in: childIds };
  }

  const query: any = { where, orderBy };
  if (select && Object.keys(select).length > 0) query.select = select;

  if (!dropdown) {
    if (take) query.take = take;
    if (skip) query.skip = skip;
  }

  const [items, total] = await Promise.all([
    this.repo.findAll<GeneralKeyValueCategory>('generalKeyValueCategory', query),
    this.repo.count<GeneralKeyValueCategory>('generalKeyValueCategory', where),
  ]);

  if (dropdown) {
    return {
      items: items.map((i) => ({ id: i.id, categoryName: i.categoryName })),
      total,
      page,
      totalPages: Math.ceil(total / limit),
      limit,
    };
  }

  const parentRelations = await this.repo.findAll<GeneralCategoryRelation>(
    'generalCategoryRelation',
    {
      where: {
        childCategoryId: { in: items.map((i) => i.id) },
        isActive: true,
        isDeleted: false,
      },
    }
  );

  const parentIds = parentRelations.map((r) => r.parentCategoryId);
  const parentCategories = parentIds.length
    ? await this.repo.findAll<GeneralKeyValueCategory>('generalKeyValueCategory', {
        where: { id: { in: parentIds }, isDeleted: false },
      })
    : [];

  const parentMap = Object.fromEntries(parentCategories.map((p) => [p.id, p]));

  const itemsWithRelations = await Promise.all(
    items.map(async (item) => {
      const relation = parentRelations.find((r) => r.childCategoryId === item.id);
      const parent = relation ? parentMap[relation.parentCategoryId] : null;

      const childRelations = await this.repo.findAll<GeneralCategoryRelation>(
        'generalCategoryRelation',
        { where: { parentCategoryId: item.id, isActive: true, isDeleted: false } }
      );

      const children = await Promise.all(
        childRelations.map((rel) =>
          this.repo.findFirst<GeneralKeyValueCategory>('generalKeyValueCategory', {
            id: rel.childCategoryId,
            isDeleted: false,
          })
        )
      );

      return {
        ...item,
        parentCategoryId: parent?.id || null,
        parent: parent ? { id: parent.id, categoryName: parent.categoryName } : null,
        children: children.map((c) => ({ id: c?.id, categoryName: c?.categoryName })),
      };
    })
  );

  return {
    items: itemsWithRelations,
    total,
    page,
    totalPages: Math.ceil(total / limit),
    limit,
  };
}




  async updateGeneralKeyValueCategory(
  id: string,
  dto: UpdateGeneralKeyValueCategoryDto,
) {
  const existing = await this.repo.findFirst<GeneralKeyValueCategory>(
    'generalKeyValueCategory',
    { id, isDeleted: false },
  );

  if (!existing) {
    return ResponseFactory.notFound(ResponseMessages.CATEGORY.NOT_FOUND);
  }

  if (dto.categoryName && dto.categoryName !== existing.categoryName) {
    const duplicate = await this.repo.findFirst<GeneralKeyValueCategory>(
      'generalKeyValueCategory',
      { categoryName: dto.categoryName, isDeleted: false },
    );
    if (duplicate) {
      return ResponseFactory.conflict(ResponseMessages.CATEGORY.ALREADY_EXISTS);
    }
  }

  if (dto.parentCategoryId) {
    if (dto.parentCategoryId === id) {
      return ResponseFactory.conflict(ResponseMessages.CATEGORY.SELF_PARENT);
    }

    const parentExists = await this.repo.findFirst<GeneralKeyValueCategory>(
      'generalKeyValueCategory',
      { id: dto.parentCategoryId, isDeleted: false },
    );

    if (!parentExists) {
      return ResponseFactory.notFound(ResponseMessages.CATEGORY.NOT_FOUND);
    }

    const descendants: string[] = [];
    const queue: string[] = [id];

    while (queue.length > 0) {
      const current = queue.shift()!;
      const children = await this.repo.findAll<GeneralCategoryRelation>(
        'generalCategoryRelation',
        { where: { parentCategoryId: current, isActive: true } },
      );

      for (const child of children) {
        if (!descendants.includes(child.childCategoryId)) {
          descendants.push(child.childCategoryId);
          queue.push(child.childCategoryId);
        }
      }
    }

    if (descendants.includes(dto.parentCategoryId)) {
      return ResponseFactory.conflict(ResponseMessages.CATEGORY.CIRCULAR_RELATION);
    }

    const existingRelation = await this.repo.findFirst<GeneralCategoryRelation>(
      'generalCategoryRelation',
      { childCategoryId: id, isActive: true },
    );

  if (existingRelation) {
  await this.repo.update<GeneralCategoryRelation, Partial<GeneralCategoryRelation>>(
    'generalCategoryRelation',
    { childCategoryId: id }, 
    { parentCategoryId: dto.parentCategoryId },
  );
} else {
  await this.repo.create<GeneralCategoryRelation, Partial<GeneralCategoryRelation>>(
    'generalCategoryRelation',
    { childCategoryId: id, parentCategoryId: dto.parentCategoryId, isActive: true },
  );
}
  }

  const updated = await this.repo.update<GeneralKeyValueCategory, Partial<GeneralKeyValueCategory>>(
    'generalKeyValueCategory',
    { id },
    {
      categoryName: dto.categoryName ?? existing.categoryName,
      description: dto.description ?? existing.description,
      isActive: dto.isActive ?? existing.isActive,
    },
  );

  return updated
}



     async deleteGeneralkeyValueCategory(ids: string[] | string) {
  const idArray = Array.isArray(ids) ? ids.filter(Boolean) : [ids].filter(Boolean);

  const existingCategories = await this.repo.findAll<GeneralKeyValueCategory>(
    'generalKeyValueCategory',
    { where: { id: { in: idArray }, isDeleted: false } }
  );

  if (!existingCategories.length) {
    return ResponseFactory.notFound('No active categories found for the given IDs.');
  }

  const foundIds = existingCategories.map(cat => cat.id);
  const notFoundIds = idArray.filter(id => !foundIds.includes(id));

  if (notFoundIds.length > 0) {
    return ResponseFactory.notFound(
      `Categories with IDs ${notFoundIds.join(', ')} not found or already deleted.`
    );
  }

  const mappedStores = await this.repo.findAll<{ categoryId: string }>(
    'generalKeyValueStore',
    {
      where: { categoryId: { in: foundIds }, isDeleted: false },
      select: { categoryId: true },
    }
  );

  if (mappedStores.length > 0) {
    const mappedIds = [...new Set(mappedStores.map(store => store.categoryId))];
    return ResponseFactory.conflict(
      `Cannot delete categories with IDs ${mappedIds.join(', ')} — they are linked to key-value stores.`
    );
  }

  await this.repo.updateMany(
    'generalCategoryRelation',
    {
      OR: [
        { parentCategoryId: { in: foundIds } },
        { childCategoryId: { in: foundIds } },
      ],
    },
    { isDeleted: true, isActive: false, updatedAt: new Date() }
  );

  await this.repo.updateMany(
    'generalKeyValueCategory',
    { id: { in: foundIds } },
    { isDeleted: true, isActive: false, updatedAt: new Date() }
  );

}


}