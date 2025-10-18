import { Injectable } from '@nestjs/common';
import { CreateGeneralKeyValueStoreDto, SearchGeneralKeyValueStoreDto, UpdateGeneralKeyValueStoreDto } from './dto/general-key-value-store.dto';
import { RpcException } from '@nestjs/microservices';
import { Status } from '@grpc/grpc-js/build/src/constants';
import { generateIplId } from '@app/shared/utils/iplIdGenerator';
import { status } from '@grpc/grpc-js';
import { PrismaService } from '../../prisma/prisma.service';
import { RepositoryService } from '@app/shared/repositories/prisma.respository';
import { GeneralKeyValueCategory } from '../general-key-value-category/interface/general-key-value-category.interface';
import { ResponseFactory } from '@app/shared';
import { GeneralKeyValueStore } from './interface/general-key-value-store.interface';
import { ResponseMessages } from '@app/shared/utils/response-messages';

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

  const { parentKeyId, categoryId, keyName, isActive, isDeleted, createdBy, updatedBy } = filters;

  let items: any[] = [];
  let total = 0;

  // ===============================
  // Parent category fetch
  // ===============================
  if (parent) {
    const parentWhere: any = {
      isActive: true,
      isDeleted: false,
      ...(categoryId ? { id: categoryId } : {}),
    };

    if (dropdown) {
      items = await this.repo.findAll<GeneralKeyValueCategory>('generalKeyValueCategory', {
        where: parentWhere,
        orderBy: { categoryName: sortOrder },
      });
      total = items.length;
    } else {
      const paginated = await this.repo.findAllPaginated<GeneralKeyValueCategory>(
        'generalKeyValueCategory',
        {
          where: parentWhere,
          skip: (parsedPage - 1) * parsedLimit,
          take: parsedLimit,
          orderBy: { categoryName: sortOrder },
          include: {
            keyValues: {
              where: { isActive: true, isDeleted: false },
              orderBy: { sortOrder: 'asc' },
            },
          },
        },
      );

      items = paginated.data;
      total = paginated.total;
    }

    const responseItems = items.map((category) => ({
      id: category.id,
      categoryName: category.categoryName,
      description: category.description,
      isActive: category.isActive,
      createdBy: category.createdBy,
      updatedBy: category.updatedBy,
      createdAt: category.createdAt,
      updatedAt: category.updatedAt,
      keyValues:
        category.keyValues?.map((kv: any) => ({
          id: kv.id,
          keyName: kv.keyName,
        })) ?? [],
    }));

    return {
      items: responseItems,
      total,
      currentPage: parsedPage,
      totalPages: Math.ceil(total / parsedLimit),
      limit: parsedLimit,
    };
  }

  // ===============================
  // Normal key-value fetch
  // ===============================
  const where: any = {
    ...(isActive == null ? {} : { isActive }),
    ...(isDeleted == null ? {} : { isDeleted }),
    ...(categoryId ? { categoryId } : {}),
    ...(parentKeyId ? { parentKeyId } : {}),
    ...(keyName ? { keyName } : {}),
    ...(createdBy ? { createdBy } : {}),
    ...(updatedBy ? { updatedBy } : {}),
  };

  if (searchTerm) {
    where.OR = [
      { keyName: { contains: searchTerm, mode: 'insensitive' } },
      { category: { categoryName: { contains: searchTerm, mode: 'insensitive' } } },
    ];
  }

  if (dropdown) {
    items = await this.repo.findWithFilters<GeneralKeyValueStore>('generalKeyValueStore', where);
    total = items.length;
  } else {
    const paginated = await this.repo.findAllPaginated<GeneralKeyValueStore>('generalKeyValueStore', {
      where,
      skip: (parsedPage - 1) * parsedLimit,
      take: parsedLimit,
      orderBy: { [sortBy]: sortOrder },
      include: {
        category: { select: { id: true, categoryName: true } },
        parent: { select: { id: true, keyName: true } },
      },
    });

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
      ? { id: store.category.id, categoryName: store.category.categoryName }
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