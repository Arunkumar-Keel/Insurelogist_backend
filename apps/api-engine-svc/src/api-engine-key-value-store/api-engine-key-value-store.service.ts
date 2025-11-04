import { RepositoryService } from '@app/shared/repositories/prisma.respository';
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma-service/prisma.service';
import { CreateApiEngineKeyValueStoreDto, UpdateApiEngineKeyValueStoreDto } from './dto/key-value-store.dto';
import { ResponseFactory } from '@app/shared';
import { ResponseMessages } from '@app/shared/utils/response-messages';
import { ApiEngineKeyValueStore } from './interface/api-engine-key-value-store.interface';
import { ApiEngineKeyValueCategory } from '../api-engine-key-value-category/interface/api-engine-key-value-category.interface';

@Injectable()
export class ApiEngineKeyValueStoreService {
  private readonly repo: RepositoryService;
  constructor(private readonly prisma: PrismaService) {
    this.repo = new RepositoryService(prisma);
  }

  async createApiEngineKeyValueStore(dto: CreateApiEngineKeyValueStoreDto) {
    const category = await this.repo.findFirst<ApiEngineKeyValueStore>(
      'apiEngineKeyValueCategory',
      { id: dto.categoryId, isDeleted: false }
    );
    if (!category) {
      return ResponseFactory.notFound(ResponseMessages.CATEGORY.NOT_FOUND);
    }
    const existingKey = await this.repo.findFirst<ApiEngineKeyValueStore>(
      'apiEngineKeyValueStore',
      { categoryId: dto.categoryId, keyName: dto.keyName, isDeleted: false }
    );
    if (existingKey) {
      return ResponseFactory.conflict(ResponseMessages.KEY_VALUE.ALREADY_EXISTS);
    }

    // Validate parent key if provided
    if (dto.parentKeyId) {
      const parentKey = await this.repo.findFirst<ApiEngineKeyValueStore>(
        'apiEngineKeyValueStore',
        { id: dto.parentKeyId, isDeleted: false, isActive: true }
      );
      if (!parentKey) {
        return ResponseFactory.notFound(
          `Parent key with ID ${dto.parentKeyId} does not exist or is inactive`
        );
      }
    }
console.log(JSON.stringify(dto.metadata, null, 2), "nknknknk");    // const parsedMetadata =
    //   typeof dto.metadata === 'string'
    //     ? JSON.parse(dto.metadata)
    //     : dto.metadata;
    const newStore = await this.repo.create<ApiEngineKeyValueStore, Partial<ApiEngineKeyValueStore>>(
      'apiEngineKeyValueStore',
      {
        categoryId: dto.categoryId,
        keyName: dto.keyName,
        parentKeyId: dto.parentKeyId ?? null,
        metadata: dto.metadata,
        isActive: dto.isActive ?? true,
      }
    );

    return newStore;
  }




  async getApiEngineKeyValueStore(id: string) {
    const store = await this.repo.findFirst<ApiEngineKeyValueStore>(
      'apiEngineKeyValueStore',
      { id, isDeleted: false }
    );

    if (!store) {

      ResponseFactory.notFound(ResponseMessages.KEY_VALUE.NOT_FOUND)

    }

    const category = await this.repo.findFirst<ApiEngineKeyValueCategory>(
      'apiEngineKeyValueCategory',
      { id: store.categoryId, isDeleted: false }
    );
    return {
      id: store.id,
      categoryId: store.categoryId,
      keyName: store.keyName,
      parentKeyId: store.parentKeyId,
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



  async listApiEngineKeyValueStore(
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
        items = await this.repo.findAll<ApiEngineKeyValueCategory>('apiEngineKeyValueCategory', {
          where: parentWhere,
          orderBy: { categoryName: sortOrder },
        });
        total = items.length;
      } else {
        const paginated = await this.repo.findAllPaginated<ApiEngineKeyValueCategory>(
          'apiEngineKeyValueCategory',
          {
            where: parentWhere,
            skip: (parsedPage - 1) * parsedLimit,
            take: parsedLimit,
            orderBy: { categoryName: sortOrder },
            include: {
              keyValues: {
                where: { isActive: true, isDeleted: false },
                orderBy: { keyName: 'asc' },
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
      items = await this.repo.findWithFilters<ApiEngineKeyValueStore>('apiEngineKeyValueStore', where);
      total = items.length;
    } else {
      const paginated = await this.repo.findAllPaginated<ApiEngineKeyValueStore>('apiEngineKeyValueStore', {
        where,
        skip: (parsedPage - 1) * parsedLimit,
        take: parsedLimit,
        orderBy: { keyName: "asc" },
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


  async updateApiEngineKeyValueStore(id: string, dto: UpdateApiEngineKeyValueStoreDto) {
    const existing = await this.repo.findFirst<ApiEngineKeyValueStore>('apiEngineKeyValueStore', {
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
      const duplicate = await this.repo.findFirst<ApiEngineKeyValueStore>('apiEngineKeyValueStore', {
        keyName: dto.keyName ?? existing.keyName,
        categoryId: dto.categoryId ?? existing.categoryId,
        isDeleted: false,
      });

      if (duplicate) {
        return ResponseFactory.conflict(ResponseMessages.KEY_VALUE.ALREADY_EXISTS);
      }
    }
    const parsedMetadata =
    typeof dto.metadata === 'string'
      ? JSON.parse(dto.metadata)
      : dto.metadata ?? existing.metadata;
    const updated = await this.repo.update<ApiEngineKeyValueStore, Partial<ApiEngineKeyValueStore>>(
      'apiEngineKeyValueStore',
      { id },
      {
        categoryId: dto.categoryId ?? existing.categoryId,
        keyName: dto.keyName ?? existing.keyName,
        parentKeyId: dto.parentKeyId ?? existing.parentKeyId,
        metadata: parsedMetadata,
        isActive: dto.isActive ?? existing.isActive,
        updatedAt: new Date(),
        
      }
    );

    return updated;
  }


  async deleteApiEngineKeyValueStore(ids: string[] | string) {
    const idArray = Array.isArray(ids)
      ? ids.filter(Boolean)
      : ids.split(',').map(id => id.trim()).filter(Boolean);

    const existing = await this.repo.findAll<ApiEngineKeyValueStore>('apiEngineKeyValueStore', {
      where: { id: { in: idArray }, isDeleted: false },
    });

    const foundIds = existing.map(kv => kv.id);
    const notFoundIds = idArray.filter(id => !foundIds.includes(id));
    if (notFoundIds.length > 0) {
      ResponseFactory.notFound(
        `Key Value Store with IDs ${notFoundIds.join(', ')} not found or already deleted`
      );
    }
    await Promise.all(
      foundIds.map(id => {
        console.log('Soft deleting  Key Value Store ID:', id);
        return this.repo.update<ApiEngineKeyValueStore, Partial<ApiEngineKeyValueStore>>(
          'apiEngineKeyValueStore',
          { id },
          { isDeleted: true, updatedAt: new Date() }
        );
      })
    );


  }
}
