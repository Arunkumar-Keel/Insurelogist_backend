import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateKeyValueStoreDto, SearchKeyValueStoreDto, UpdateKeyValueStoreDto } from './dto/motor-key-value-store.dto';
import { RepositoryService } from '@app/shared/repositories/prisma.respository';
import { MotorCategoryRelation, MotorKeyValueCategory } from '../motor-key-value-category/interface/motor-key-value-category.interface';
import { MotorKeyValueStore } from './interface/motor-key-value-store.interface';
import { ResponseFactory } from '@app/shared';
import { ResponseMessages } from '@app/shared/utils/response-messages';
import { buildQueryOptions } from '@app/shared/utils/query-utils';

@Injectable()
export class MotorKeyValueStoreService {
  private readonly repo: RepositoryService;
  constructor(private readonly prisma: PrismaService) {
    this.repo = new RepositoryService(prisma);
  }


 async createKeyValueStore(dto: CreateKeyValueStoreDto) {
  const category = await this.repo.findFirst<MotorKeyValueCategory>(
    'motorKeyValueCategory',
    { id: dto.categoryId, isDeleted: false }
  );
  if (!category) ResponseFactory.notFound(`Category with ID ${dto.categoryId} not found`);
if (dto.parentKeyId) {
    const parent = await this.repo.findFirst<MotorKeyValueStore>(
      'motorKeyValueStore',
      { id: dto.parentKeyId, isDeleted: false }
    );
    if (!parent) {
      return ResponseFactory.notFound(`Parent key with ID ${dto.parentKeyId} not found`);
    }
  
  const existingKey = await this.repo.findFirst<MotorKeyValueStore>(
    'motorKeyValueStore',
    { categoryId: dto.categoryId, keyName: dto.keyName, isDeleted: false }
  );
  
  if (existingKey)
    ResponseFactory.conflict(`Key '${dto.keyName}' already exists in this category`);
}
  const newStore = await this.repo.create<MotorKeyValueStore, Partial<MotorKeyValueStore>>(
    'motorKeyValueStore',
    {
      categoryId: dto.categoryId,
      keyName: dto.keyName,
      parentKeyId: dto.parentKeyId ?? null,
      sortOrder: dto.sortOrder ?? 0,
      isActive: dto.isActive ?? true,
    }
  );

  return newStore;
}



 async getKeyValueStore(id: string) {
  const keyValue = await this.repo.findFirst<MotorKeyValueStore>('motorKeyValueStore', {
    id,
    isDeleted: false,
  });

  if (!keyValue) {
    return ResponseFactory.notFound(ResponseMessages.KEY_VALUE.NOT_FOUND);
  }

  const category = await this.repo.findFirst<MotorKeyValueCategory>('motorKeyValueCategory', {
    id: keyValue.categoryId,
    isDeleted: false,
  });

  const result = {
    id: keyValue.id,
    keyName: keyValue.keyName,
    parentKeyId: keyValue.parentKeyId ?? null,
    sortOrder: keyValue.sortOrder,
    isActive: keyValue.isActive,
    createdAt: keyValue.createdAt?.toISOString() ?? '',
    updatedAt: keyValue.updatedAt?.toISOString() ?? '',
    category: category
      ? {
          id: category.id,
          name: category.categoryName,
          description: category.description ?? '',
        }
      : null,
    parent: null,      
    keyValues: [],     
  };
  return result;
}




async listKeyValueStorePaginated(
  page: number,
  limit: number,
  filters: Record<string, any> = {},
  sortBy: string = 'createdAt',
  sortOrder: 'asc' | 'desc' = 'desc',
  searchTerm?: string,
  dropdown: boolean = false,
  parent?: boolean,
) {
  const parsedPage = page && page > 0 ? Number(page) : 1;
  const parsedLimit = limit && limit > 0 ? Number(limit) : 10;

  const {
    parentKeyId,
    categoryId,
    code,
    keyName,
    isActive,
    isDeleted,
    createdBy,
    updatedBy,
  } = filters;

  let items: any[] = [];
  let total = 0;

  //   Parent mode (fetch direct related data only)
  if (parent) {
    if (!parentKeyId) {
      return {
        items: [],
        total: 0,
        currentPage: parsedPage,
        totalPages: 0,
        limit: parsedLimit,
      };
    }

    //  Get the parent key-value row
    const parentKeyValue = await this.repo.findFirst<MotorKeyValueStore>(
      'motorKeyValueStore',
      { id: parentKeyId, isDeleted: false },
    );

    if (!parentKeyValue) {
      return {
        items: [],
        total: 0,
        currentPage: parsedPage,
        totalPages: 0,
        limit: parsedLimit,
      };
    }

    //  Get the parent categoryId
    const parentCategoryId = parentKeyValue.categoryId;

    //  Get direct child categories from relation table
    const relations = await this.repo.findAll<MotorCategoryRelation>(
      'motorCategoryRelation',
      {
        where: { parentCategoryId: parentCategoryId, isActive: true },
        select: { childCategoryId: true },
      },
    );

    const childCategoryIds = relations.map((r) => r.childCategoryId);

    if (childCategoryIds.length === 0) {
      return {
        items: [],
        total: 0,
        currentPage: parsedPage,
        totalPages: 0,
        limit: parsedLimit,
      };
    }

    //  Fetch categories (direct children only)
    const parentWhere: any = {
      id: { in: childCategoryIds },
      isActive: true,
      isDeleted: false,
    };

    if (dropdown) {
      const { select } = buildQueryOptions({
        entityName: 'motorKeyValueCategory',
        dropdown: true,
      });

      const items = await this.repo.findAll('motorKeyValueCategory', {
        where: parentWhere,
        select,
        orderBy: { categoryName: sortOrder },
      });

      const total = items.length;

      return {
        items,
        total,
        currentPage: parsedPage,
        totalPages: Math.ceil(total / parsedLimit),
        limit: parsedLimit,
      };
    }

    //  Paginated category + key-value data
    const paginated = await this.repo.findAllPaginated<MotorKeyValueCategory>(
      'motorKeyValueCategory',
      {
        where: parentWhere,
        skip: (parsedPage - 1) * parsedLimit,
        take: parsedLimit,
        orderBy: { categoryName: sortOrder },
        include: {
          keyValues: {
            where: {
              isActive: true,
              isDeleted: false,
              parentKeyId: parentKeyId, 
            },
            orderBy: { sortOrder: 'asc' },
          },
        },
      },
    );

    const responseItems = paginated.data.map((category: any) => ({
      id: category.id,
      categoryName: category.categoryName,
      code: category.code,
      isActive: category.isActive,
      createdBy: category.createdBy,
      updatedBy: category.updatedBy,
      createdAt: category.createdAt,
      updatedAt: category.updatedAt,
      keyValues:
        category.keyValues?.map((kv: any) => ({
          id: kv.id,
          keyName: kv.keyName,
          parentKeyId: kv.parentKeyId,
          categoryId: kv.categoryId,
        })) ?? [],
    }));

    return {
      items: responseItems,
      total: paginated.total,
      currentPage: parsedPage,
      totalPages: Math.ceil(paginated.total / parsedLimit),
      limit: parsedLimit,
    };
  }

  // Normal key-value store listing
  const where: any = {
    ...(isActive === undefined ? {} : { isActive }),
    ...(isDeleted === undefined ? { isDeleted: false } : { isDeleted }),
    ...(categoryId ? { categoryId } : {}),
    ...(code ? { category: { code } } : {}),
    ...(parentKeyId ? { parentKeyId } : {}),
    ...(keyName ? { keyName } : {}),
    ...(createdBy ? { createdBy } : {}),
    ...(updatedBy ? { updatedBy } : {}),
  };

  // Search filter
  if (searchTerm) {
    where.OR = [
      { keyName: { contains: searchTerm, mode: 'insensitive' } },
      {
        category: {
          categoryName: { contains: searchTerm, mode: 'insensitive' },
        },
      },
    ];
  }

  // Dropdown mode
  if (dropdown) {
    const { select } = buildQueryOptions({
      entityName: 'motorKeyValueStore',
      dropdown: true,
    });

    items = await this.repo.findAll('motorKeyValueStore', {
      where,
      select,
      orderBy: { [sortBy]: sortOrder },
    });
    total = items.length;
  } else {
    const paginated = await this.repo.findAllPaginated<MotorKeyValueStore>(
      'motorKeyValueStore',
      {
        where,
        skip: (parsedPage - 1) * parsedLimit,
        take: parsedLimit,
        orderBy: { [sortBy]: sortOrder },
        include: {
          category: { select: { id: true, categoryName: true, code: true } },
          parent: { select: { id: true, keyName: true } },
        },
      },
    );

    items = paginated.data;
    total = paginated.total;
  }

  const responseItems = items.map((store) => ({
    id: store.id,
    categoryId: store.categoryId,
    keyName: store.keyName,
    parentKeyId: store.parentKeyId,
    sortOrder: store.sortOrder,
    isActive: store.isActive,
    createdBy: store.createdBy,
    updatedBy: store.updatedBy,
    createdAt: store.createdAt,
    updatedAt: store.updatedAt,
    category: store.category
      ? {
          id: store.category.id,
          categoryName: store.category.categoryName,
          code: store.category.code,
        }
      : null,
    parent: store.parent
      ? { id: store.parent.id, keyName: store.parent.keyName }
      : null,
  }));

  return {
    items: responseItems,
    total,
    currentPage: parsedPage,
    totalPages: Math.ceil(total / parsedLimit),
    limit: parsedLimit,
  };
}





  async updateKeyValueStore(id: string, dto: UpdateKeyValueStoreDto) {
      const existing = await this.repo.findFirst<MotorKeyValueStore>('motorKeyValueStore', {
        id,
        isDeleted: false,
      });

      if (!existing) {
        return ResponseFactory.notFound(ResponseMessages.KEY_VALUE.NOT_FOUND);
      }
      if ((dto.keyName && dto.keyName !== existing.keyName) ||
        (dto.categoryId && dto.categoryId !== existing.categoryId)) {

        const duplicate = await this.repo.findFirst<MotorKeyValueStore>('motorKeyValueStore', {
          keyName: dto.keyName ?? existing.keyName,
          categoryId: dto.categoryId ?? existing.categoryId,
          isDeleted: false,
        });

        if (duplicate) {
              ResponseFactory.conflict(ResponseMessages.KEY_VALUE.ALREADY_EXISTS);

      }

      const updated = await this.repo.update<MotorKeyValueStore, Partial<MotorKeyValueStore>>(
        'motorKeyValueStore',
        { id },
        {
          categoryId: dto.categoryId ?? existing.categoryId,
          keyName: dto.keyName ?? existing.keyName,
          parentKeyId: dto.parentKeyId ?? existing.parentKeyId,
          sortOrder: dto.sortOrder ?? existing.sortOrder,
          isActive: dto.isActive ?? existing.isActive,
        }
      );

      return ResponseFactory.success(updated, ResponseMessages.KEY_VALUE.UPDATE_SUCCESS);

    } 
  
  }

  async deletekeyValueStore(ids: string[] | string) {
const idArray = Array.isArray(ids)
    ? ids.filter(Boolean)
    : ids.split(',').map(id => id.trim()).filter(Boolean);

      const existing = await this.repo.findAll<MotorKeyValueStore>('motorKeyValueStore', {
        where: { id: { in: idArray }, isDeleted: false },
      });

      const foundIds = existing.map((kv) => kv.id);
      const notFoundIds = idArray.filter((id) => !foundIds.includes(id));

      if (notFoundIds.length > 0) {
        ResponseFactory.notFound(
          `Motor Key Value Store with IDs ${notFoundIds.join(', ')} not found or already deleted`
        );
      }

      await Promise.all(
        foundIds.map((id) => {
          console.log('Updating ID:', id);
          return this.repo.update<MotorKeyValueStore, Partial<MotorKeyValueStore>>(
            'motorKeyValueStore',
            { id },
            { isDeleted: true, updatedAt: new Date() }
          );
        })
      );

      return ResponseFactory.success(
        { deletedCount: foundIds.length },
        ResponseMessages.KEY_VALUE.DELETE_SUCCESS
      );
    } 
  


  async keyValueStoreSearch(dto: SearchKeyValueStoreDto) {
    const { page = 1, limit = 10, search } = dto;
    const skip = (page - 1) * limit;
    const where: any = { deleted: false };

    if (search && search.trim() !== '') {
      const term = search.trim();
      where.OR = [
        { keyName: { contains: term, mode: 'insensitive' } },
        { iplId: { contains: term, mode: 'insensitive' } },
        { categoryId: { contains: term, mode: 'insensitive' } },

      ];
    }

    const [items, total] = await this.prisma.$transaction([
      this.prisma.motorKeyValueStore.findMany({
        skip,
        take: limit,
        where,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.motorKeyValueStore.count({ where }),
    ]);

    return { items, total, page, limit };
  }

}
