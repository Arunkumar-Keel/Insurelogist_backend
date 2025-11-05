import { Injectable } from '@nestjs/common';
import { CreateGeneralKeyValueStoreDto, UpdateGeneralKeyValueStoreDto } from './dto/general-key-value-store.dto';
import { RpcException } from '@nestjs/microservices';
import { status } from '@grpc/grpc-js';
import { PrismaService } from '../../prisma/prisma.service';
import { RepositoryService } from '@app/shared/repositories/prisma.respository';
import { GeneralCategoryRelation, GeneralKeyValueCategory } from '../general-key-value-category/interface/general-key-value-category.interface';
import { ResponseFactory } from '@app/shared';
import { GeneralKeyValueStore } from './interface/general-key-value-store.interface';
import { ResponseMessages } from '@app/shared/utils/response-messages';
import { buildQueryOptions } from '@app/shared/utils/query-utils';

@Injectable()
export class GeneralKeyValueStoreService {
 private readonly repo: RepositoryService;
   constructor(private readonly prisma: PrismaService) {
     this.repo = new RepositoryService(prisma);
   }

async createGeneralKeyValueStore(dto: CreateGeneralKeyValueStoreDto) {
  const category = await this.repo.findFirst<GeneralKeyValueCategory>(
    'generalKeyValueCategory',
    { id: dto.categoryId, isDeleted: false }
  );
  if (!category) {
    return ResponseFactory.notFound(ResponseMessages.CATEGORY.NOT_FOUND);
  }
  const existingKey = await this.repo.findFirst<GeneralKeyValueStore>(
    'generalKeyValueStore',
    { categoryId: dto.categoryId, keyName: dto.keyName, isDeleted: false }
  );
  if (existingKey) {
    return ResponseFactory.conflict(ResponseMessages.KEY_VALUE.ALREADY_EXISTS);
  }

  // Validate parent key if provided
  if (dto.parentKeyId) {
    const parentKey = await this.repo.findFirst<GeneralKeyValueStore>(
      'generalKeyValueStore',
      { id: dto.parentKeyId, isDeleted: false, isActive: true }
    );
    if (!parentKey) {
      return ResponseFactory.notFound(
        `Parent key with ID ${dto.parentKeyId} does not exist or is inactive`
      );
    }
  }
  const newStore = await this.repo.create<GeneralKeyValueStore, Partial<GeneralKeyValueStore>>(
    'generalKeyValueStore',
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



  
 async getGeneralKeyValueStore(id: string) {
  const store = await this.repo.findFirst<GeneralKeyValueStore>(
    'generalKeyValueStore',
    { id, isDeleted: false }
  );

  if (!store) {
    throw new RpcException({
      code: status.NOT_FOUND,
      message: ResponseMessages.KEY_VALUE.NOT_FOUND,
    });
  }

  const category = await this.repo.findFirst<GeneralKeyValueCategory>(
    'generalKeyValueCategory',
    { id: store.categoryId, isDeleted: false }
  );
  return {
    id: store.id,
    categoryId: store.categoryId,
    keyName: store.keyName,
    parentKeyId: store.parentKeyId ,
    sortOrder: store.sortOrder,
    isActive: store.isActive,
    createdAt: store.createdAt?.toISOString() ?? '',
    updatedAt: store.updatedAt?.toISOString() ?? '',
    category: category
      ? {
          id: category.id,
          categoryName: category.categoryName,
          description: category.description ?? '',
        }
      : null,
    parent: null, 
    keyValues: [], 
  };
}



async listGeneralKeyValueStoreAll(
  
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

  
 if (parent) {
  if (!categoryId) {
    return {
      items: [],
      total: 0,
      currentPage: parsedPage,
      totalPages: 0,
      limit: parsedLimit,
    };
  }
 
  //  Find parent category for given categoryId
  const relation = await this.repo.findFirst<GeneralCategoryRelation>(
    'generalCategoryRelation',
    {
       childCategoryId: categoryId, isActive: true ,
      // select: { parentCategoryId: true },
    },
  );
 
  if (!relation?.parentCategoryId) {
    return {
      items: [],
      total: 0,
      currentPage: parsedPage,
      totalPages: 0,
      limit: parsedLimit,
    };
  }
 
  const parentCategoryId = relation.parentCategoryId;
 
  //  Fetch key-value stores for parent category
  const where: any = {
    categoryId: parentCategoryId,
    isActive: true,
    isDeleted: false,
  };
 
  //  Dropdown mode
  if (dropdown) {
    const { select } = buildQueryOptions({
      entityName: 'generalKeyValueStore',
      dropdown: true,
    });
 
    items = await this.repo.findAll('generalKeyValueStore', {
      where,
      select,
      orderBy: { [sortBy]: sortOrder },
    });
 
    total = items.length;
 
    return {
      items,
      total,
      currentPage: parsedPage,
      totalPages: Math.ceil(total / parsedLimit),
      limit: parsedLimit,
    };
  }
 
  //  Paginated mode
  const paginated = await this.repo.findAllPaginated<GeneralKeyValueStore>(
    'generalKeyValueStore',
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
 
  const responseItems = paginated.data.map((store: any) => ({
    id: store.id,
    keyName: store.keyName,
    categoryId: store.categoryId,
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
    total: paginated.total,
    currentPage: parsedPage,
    totalPages: Math.ceil(paginated.total / parsedLimit),
    limit: parsedLimit,
  };
}

  //  Normal (non-parent) KeyValueStore listing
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

  // Search condition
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

  //  Dropdown mode for normal flow
  if (dropdown) {
    const { select } = buildQueryOptions({
      entityName: 'generalKeyValueStore',
      dropdown: true,
    });

    items = await this.repo.findAll('generalKeyValueStore', {
      where,
      select,
      orderBy: { [sortBy]: sortOrder },
    });
    total = items.length;
  } else {
    //  Paginated normal mode
    const paginated = await this.repo.findAllPaginated<GeneralKeyValueStore>(
      'generalKeyValueStore',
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
  //  Final unified response mapping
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



 async updateGeneralKeyValueStore(id: string, dto: UpdateGeneralKeyValueStoreDto) {
  const existing = await this.repo.findFirst<GeneralKeyValueStore>('generalKeyValueStore', {
    id,
    isDeleted: false,
  });

  if (!existing) {
    return ResponseFactory.notFound(ResponseMessages.KEY_VALUE.NOT_FOUND);
  }

  if (
    (dto.keyName && dto.keyName !== existing.keyName) ||
    (dto.categoryId && dto.categoryId !== existing.categoryId)
  ) {
    const duplicate = await this.repo.findFirst<GeneralKeyValueStore>('generalKeyValueStore', {
      keyName: dto.keyName ?? existing.keyName,
      categoryId: dto.categoryId ?? existing.categoryId,
      isDeleted: false,
    });

    if (duplicate) {
      return ResponseFactory.conflict(ResponseMessages.KEY_VALUE.ALREADY_EXISTS);
    }
  }
  const updated = await this.repo.update<GeneralKeyValueStore, Partial<GeneralKeyValueStore>>(
    'generalKeyValueStore',
    { id },
    {
      categoryId: dto.categoryId ?? existing.categoryId,
      keyName: dto.keyName ?? existing.keyName,
      parentKeyId: dto.parentKeyId ?? existing.parentKeyId,
      sortOrder: dto.sortOrder ?? existing.sortOrder,
      isActive: dto.isActive ?? existing.isActive,
      updatedAt: new Date(),
    }
  );

  return updated;
}


 async deleteGeneralKeyValueStore(ids: string[] | string) {
  const idArray = Array.isArray(ids)
    ? ids.filter(Boolean)
    : ids.split(',').map(id => id.trim()).filter(Boolean);

  const existing = await this.repo.findAll<GeneralKeyValueStore>('generalKeyValueStore', {
    where: { id: { in: idArray }, isDeleted: false },
  });

  const foundIds = existing.map(kv => kv.id);
  const notFoundIds = idArray.filter(id => !foundIds.includes(id));
  if (notFoundIds.length > 0) {
    ResponseFactory.notFound(
      `General Key Value Store with IDs ${notFoundIds.join(', ')} not found or already deleted`
    );
  }
  await Promise.all(
    foundIds.map(id => {
      console.log('Soft deleting General Key Value Store ID:', id);
      return this.repo.update<GeneralKeyValueStore, Partial<GeneralKeyValueStore>>(
        'generalKeyValueStore',
        { id },
        { isDeleted: true, updatedAt: new Date() }
      );
    })
  );

  
}


//   async GeneralkeyValueStoreSearch(dto: SearchGeneralKeyValueStoreDto) {
//     const { page = 1, limit = 10, search } = dto;
//     const skip = (page - 1) * limit;
//     const where: any = { deleted: false };

//     if (search && search.trim() !== '') {
//       const term = search.trim();
//       where.OR = [
//         { keyName: { contains: term, mode: 'insensitive' } },
//         { iplId: { contains: term, mode: 'insensitive' } },
//         { categoryId: { contains: term, mode: 'insensitive' } },
//       ];
//     }

//     const [items, total] = await this.prisma.$transaction([
//       this.prisma.generalKeyValueStore.findMany({
//         skip,
//         take: limit,
//         where,
//         orderBy: { createdAt: 'desc' },
//         include: { category: true }, 
//       }),
//       this.prisma.generalKeyValueStore.count({ where }),
//     ]);

//     // Format response
//     const responseItems = items.map((store) => ({
//       id: store.id,
//       categoryId: store.categoryId,
//       keyName: store.keyName,
//       iplId: store.iplId,
//       parentKeyId: store.parentKeyId,
//       sortOrder: store.sortOrder,
//       active: store.active,
//       category: store.category
//         ? { id: store.category.id, categoryName: store.category.categoryName }
//         : null,
//     }));

//     return { 
//       items: responseItems, 
//       total, 
//       page, 
//       limit,
//       totalPages: Math.ceil(total / limit)
//     };
//   }
}