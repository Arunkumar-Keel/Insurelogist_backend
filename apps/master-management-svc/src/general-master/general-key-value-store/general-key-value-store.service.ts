import { Injectable } from '@nestjs/common';
import { CreateGeneralKeyValueStoreDto, SearchGeneralKeyValueStoreDto, UpdateGeneralKeyValueStoreDto } from './dto/general-key-value-store.dto';
import { RpcException } from '@nestjs/microservices';
import { Status } from '@grpc/grpc-js/build/src/constants';
import { generateIplId } from '@app/shared/utils/iplIdGenerator';
import { status } from '@grpc/grpc-js';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class GeneralKeyValueStoreService {
  constructor(
    private readonly prisma: PrismaService
  ) { }

async createGeneralKeyValueStore(dto: CreateGeneralKeyValueStoreDto) {
  try {
    const category = await this.prisma.generalKeyValueCategory.findFirst({
      where: { id: dto.categoryId, deleted: false },
    });

    if (!category) {
      throw new RpcException({
        code: Status.NOT_FOUND,
        message: `Category with ID ${dto.categoryId} not found`,
      });
    }

    if (dto.parentKeyId) {
      const parentKey = await this.prisma.generalKeyValueStore.findFirst({
        where: { id: dto.parentKeyId, deleted: false, active: true },
      });
      if (!parentKey) {
        throw new RpcException({
          code: Status.NOT_FOUND,
          message: `Parent key with ID ${dto.parentKeyId} does not exist or is inactive`,
        });
      }
    }

    const iplId = await generateIplId({
      prefixSource: dto.keyName,
      model: this.prisma.generalKeyValueStore,
      fieldName: 'iplId',
    });

    return await this.prisma.generalKeyValueStore.create({
      data: {
        categoryId: dto.categoryId,
        keyName: dto.keyName,
        iplId,
        parentKeyId: dto.parentKeyId ?? null,
        sortOrder: dto.sortOrder ?? 0,
        active: dto.active ?? true,
      },
    });
  } catch (err: any) {
    if (err.code === 'P2002') {
      throw new RpcException({
        code: status.ALREADY_EXISTS,
        message: `Key name "${dto.keyName}" already exists in this category`,
      });
    }
    if (err.code === 'P2003') {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: `Category with ID ${dto.categoryId} does not exist`,
      });
    }
    throw new RpcException({
      code: status.INTERNAL,
      message: err.message || 'Internal server error',
    });
  }
}


  
  async getGeneralKeyValueStore(id: string) {
    const store = await this.prisma.generalKeyValueStore.findUnique({
      where: { id, deleted: false },
      include: { category: true }, 
    });

    if (!store) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: `KeyValue Store with ID ${id} not found`,
      });
    }

    return {
      id: store.id,
      categoryId: store.categoryId,
      keyName: store.keyName,
      iplId: store.iplId,
      parentKeyId: store.parentKeyId,
      sortOrder: store.sortOrder,
      active: store.active,
      category: store.category
        ? { id: store.category.id, categoryName: store.category.categoryName }
        : null,
    };
  }

async listGeneralKeyValueStoreAll(
  page: number,
  limit: number,
  filters: Record<string, any> = {},
  sortBy: string = "createdAt",
  sortOrder: "asc" | "desc" = "desc",
  searchTerm?: string,
  dropdown: boolean = false,
  parent?: boolean
): Promise<{
  items: any[];
  total: number;
  currentPage: number;
  totalPages: number;
  limit: number;
}> {
  const parsedPage = page && page > 0 ? Number(page) : 1;
  const parsedLimit = limit && limit > 0 ? Number(limit) : 10;

  const { parentKeyId, categoryId, keyName, active, deleted, createdBy, updatedBy } = filters;

  let items: any[] = [];
  let total = 0;

  // ===============================
  // Parent category fetch
  // ===============================
  if (parent) {
    if (dropdown) {
      const parentRelations = await this.prisma.generalCategoryRelation.findMany({
        where: {
          active: true,
          parentCategory: {
            is: {
              active: true,
              deleted: false,
              ...(categoryId ? { id: categoryId } : {}),
            },
          },
        },
        include: { parentCategory: true },
        distinct: ["parentCategoryId"],
        orderBy: { parentCategory: { categoryName: "asc" } },
      });

      items = parentRelations.map((r) => r.parentCategory);
      total = items.length;
    } else {
      const distinctParents = await this.prisma.generalCategoryRelation.findMany({
        where: {
          active: true,
          parentCategory: {
            is: {
              active: true,
              deleted: false,
              ...(categoryId ? { id: categoryId } : {}),
            },
          },
        },
        select: { parentCategoryId: true },
        distinct: ["parentCategoryId"],
      });

      total = distinctParents.length;

      const parentRelations = await this.prisma.generalCategoryRelation.findMany({
        where: {
          active: true,
          parentCategory: {
            is: {
              active: true,
              deleted: false,
              ...(categoryId ? { id: categoryId } : {}),
            },
          },
        },
        include: {
          parentCategory: {
            include: {
              keyValues: {
                where: { active: true, deleted: false },
                take: 5,
                orderBy: { sortOrder: "asc" },
              },
            },
          },
        },
        distinct: ["parentCategoryId"],
        take: parsedLimit,
        skip: (parsedPage - 1) * parsedLimit,
        orderBy: { parentCategory: { categoryName: sortOrder as "asc" | "desc" } },
      });

      items = parentRelations.map((r) => r.parentCategory);
    }

    const responseItems = items.map((category) => ({
      id: category.id,
      categoryName: category.categoryName,
      iplIdFormat: category.iplIdFormat,
      description: category.description,
      active: category.active,
      createdBy: category.createdBy,
      updatedBy: category.updatedBy,
      createdAt: category.createdAt,
      updatedAt: category.updatedAt,
      keyValues: category.keyValues?.map((kv: any) => ({
        id: kv.id,
        keyName: kv.keyName,
        iplId: kv.iplId,
        sortOrder: kv.sortOrder,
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
    ...(active !== undefined ? { active } : {}),
    ...(deleted !== undefined ? { deleted } : {}),
    ...(categoryId ? { categoryId } : {}),
    ...(parentKeyId ? { parentKeyId } : {}),
    ...(keyName ? { keyName: { contains: keyName, mode: "insensitive" } } : {}),
    ...(createdBy ? { createdBy } : {}),
    ...(updatedBy ? { updatedBy } : {}),
  };

  if (dropdown) {
    items = await this.prisma.generalKeyValueStore.findMany({
      where,
      orderBy: { [sortBy]: sortOrder },
    });
    total = items.length;
  } else {
    [items, total] = await this.prisma.$transaction([
      this.prisma.generalKeyValueStore.findMany({
        where,
        orderBy: { [sortBy]: sortOrder },
        take: parsedLimit,
        skip: (parsedPage - 1) * parsedLimit,
        include: {
          category: { select: { id: true, categoryName: true } },
          parent: { select: { id: true, keyName: true, iplId: true } },
        },
      }),
      this.prisma.generalKeyValueStore.count({ where }),
    ]);
  }

  const responseItems = items.map((store) => ({
    id: store.id,
    categoryId: store.categoryId,
    keyName: store.keyName,
    iplId: store.iplId,
    parentKeyId: store.parentKeyId,
    sortOrder: store.sortOrder,
    active: store.active,
    createdBy: store.createdBy,
    updatedBy: store.updatedBy,
    createdAt: store.createdAt,
    updatedAt: store.updatedAt,
    category: store.category
      ? { id: store.category.id, categoryName: store.category.categoryName }
      : null,
    parent: store.parent
      ? { id: store.parent.id, keyName: store.parent.keyName, iplId: store.parent.iplId }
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
    try {
      const existing = await this.prisma.generalKeyValueStore.findUnique({
        where: { id, deleted: false },
      });

      if (!existing) {
        throw new RpcException({
          code: status.NOT_FOUND,
          message: `KeyValue Store with ID ${id} not found`,
        });
      }

      // Check for duplicates if keyName or categoryId is being updated
      if ((dto.keyName && dto.keyName !== existing.keyName) ||
        (dto.categoryId && dto.categoryId !== existing.categoryId)) {
        const duplicate = await this.prisma.generalKeyValueStore.findFirst({
          where: {
            keyName: dto.keyName ?? existing.keyName,
            categoryId: dto.categoryId ?? existing.categoryId,
            deleted: false,
            NOT: { id },
          },
        });
        if (duplicate) {
          throw new RpcException({
            code: status.ALREADY_EXISTS,
            message: `Key name "${dto.keyName}" already exists in this category`,
          });
        }
      }

      return await this.prisma.generalKeyValueStore.update({
        where: { id },
        data: {
          categoryId: dto.categoryId ?? existing.categoryId,
          keyName: dto.keyName ?? existing.keyName,
          parentKeyId: dto.parentKeyId ?? existing.parentKeyId,
          sortOrder: dto.sortOrder ?? existing.sortOrder,
          active: dto.active ?? existing.active,
        },
      });
    } catch (err: any) {
      if (err instanceof RpcException) throw err;

      // Handle unique constraint violation on update
      if (err.code === 'P2002') {
        throw new RpcException({
          code: status.ALREADY_EXISTS,
          message: `Key name "${dto.keyName}" already exists in this category`,
        });
      }

      throw new RpcException({
        code: status.INTERNAL,
        message: err.message || 'Internal server error',
      });
    }
  }

  async deleteGeneralKeyValueStore(ids: string[] | string) {
    // Convert single string to array
  const idArray = Array.isArray(ids) ? ids : [ids];

  const existing = await this.prisma.generalKeyValueStore.findMany({
    where: { 
      id: { in: idArray },
      deleted: false 
    },
  });

  const foundIds = existing.map(keystore => keystore.id);
  const notFoundIds = idArray.filter(id => !foundIds.includes(id));

  if (notFoundIds.length > 0) {
    throw new RpcException({
      code: status.NOT_FOUND,
      message: `General Key Value Store with IDs ${notFoundIds.join(', ')} not found or already deleted`,
    });
  }

  // Soft delete instead of hard delete
  await this.prisma.generalKeyValueStore.updateMany({
    where: { 
      id: { in: foundIds } 
    },
    data: { 
      deleted: true,
      updatedAt: new Date() 
    },
  });

  return { 
    message: `Deleted successfully`,
    deletedCount: foundIds.length 
  };
}

  async GeneralkeyValueStoreSearch(dto: SearchGeneralKeyValueStoreDto) {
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
      this.prisma.generalKeyValueStore.findMany({
        skip,
        take: limit,
        where,
        orderBy: { createdAt: 'desc' },
        include: { category: true }, 
      }),
      this.prisma.generalKeyValueStore.count({ where }),
    ]);

    // Format response
    const responseItems = items.map((store) => ({
      id: store.id,
      categoryId: store.categoryId,
      keyName: store.keyName,
      iplId: store.iplId,
      parentKeyId: store.parentKeyId,
      sortOrder: store.sortOrder,
      active: store.active,
      category: store.category
        ? { id: store.category.id, categoryName: store.category.categoryName }
        : null,
    }));

    return { 
      items: responseItems, 
      total, 
      page, 
      limit,
      totalPages: Math.ceil(total / limit)
    };
  }
}