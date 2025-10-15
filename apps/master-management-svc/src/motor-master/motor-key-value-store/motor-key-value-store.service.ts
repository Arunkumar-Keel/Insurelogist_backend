import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateKeyValueStoreDto, SearchKeyValueStoreDto, UpdateKeyValueStoreDto } from '../dtos/motor-key-value-store';
import { status } from '@grpc/grpc-js';
import { RpcException } from '@nestjs/microservices';
import { generateIplId } from '@app/shared/utils/iplIdGenerator';
import { buildQueryOptions } from '@app/shared/utils/query-utils';

@Injectable()
export class MotorKeyValueStoreService {
 constructor(
     private readonly prisma: PrismaService
   ) { }
  

  async createKeyValueStore(dto: CreateKeyValueStoreDto) {
     try {
       // Optional: Validate category exists first
       const category = await this.prisma.motorKeyValueCategory.findUnique({
         where: { id: dto.categoryId },
       });
       if (!category) {
         throw new RpcException({
           code: status.NOT_FOUND,
           message: `Category with ID ${dto.categoryId} not found`,
         });
       }
 
       const iplId = await generateIplId({
         prefixSource: dto.keyName,
         model: this.prisma.motorKeyValueStore,
         fieldName: 'iplId',
       });
 
       return await this.prisma.motorKeyValueStore.create({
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
       // Prisma foreign key constraint
       if (err.code === 'P2003') {
         throw new RpcException({
           code: status.NOT_FOUND,
           message: `Category with ID ${dto.categoryId} does not exist`,
         });
       }
 
       // Other unknown errors
       throw new RpcException({
         code: status.INTERNAL,
         message: err.message || 'Internal server error',
       });
     }
   }
 
 
  async listKeyValueStore() {
   const items = await this.prisma.motorKeyValueStore.findMany({
     include: {
       category: true, // Include associated category details
     },
   });
 
   if (items.length === 0) throw new NotFoundException('No category key value found');
 
   // Optional: format the response to include category details neatly
   const formattedItems = items.map(item => ({
     id: item.id,
     keyName: item.keyName,
     iplId: item.iplId,
     sortOrder: item.sortOrder,
     active: item.active,
     parentKeyId: item.parentKeyId ?? null,
     category: {
       id: item.category.id,
       name: item.category.categoryName,
       iplIdFormat: item.category.iplIdFormat,
       description: item.category.description,
     },
   }));
 
   return { items: formattedItems };
 }
 
 
  async getKeyValueStore(id: string) {
   const keyValue = await this.prisma.motorKeyValueStore.findUnique({
     where: { id },
     include: {
       category: true, // This will fetch the entire category row
     },
   });
 
   if (!keyValue) {
     throw new NotFoundException(`Key Value with ID ${id} not found`);
   }
 
   // Return keyValue along with category details in a cleaner format
   return {
     id: keyValue.id,
     keyName: keyValue.keyName,
     iplId: keyValue.iplId,
     sortOrder: keyValue.sortOrder,
     active: keyValue.active,
     category: {
       id: keyValue.category.id,
       name: keyValue.category.categoryName,
       iplIdFormat: keyValue.category.iplIdFormat,
       description: keyValue.category.description,
     },
   };
 }
 
 
   async listKeyValueStorePaginated( page: number,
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
      const parentRelations = await this.prisma.motorCategoryRelation.findMany({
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
      const distinctParents = await this.prisma.motorCategoryRelation.findMany({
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

      const parentRelations = await this.prisma.motorCategoryRelation.findMany({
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
    items = await this.prisma.motorKeyValueStore.findMany({
      where,
      orderBy: { [sortBy]: sortOrder },
    });
    total = items.length;
  } else {
    [items, total] = await this.prisma.$transaction([
      this.prisma.motorKeyValueStore.findMany({
        where,
        orderBy: { [sortBy]: sortOrder },
        take: parsedLimit,
        skip: (parsedPage - 1) * parsedLimit,
        include: {
          category: { select: { id: true, categoryName: true } },
          parent: { select: { id: true, keyName: true, iplId: true } },
        },
      }),
      this.prisma.motorKeyValueStore.count({ where }),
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
   
 
   async updateKeyValueStore(id: string, dto: UpdateKeyValueStoreDto) {
     try {
       const existing = await this.prisma.motorKeyValueStore.findUnique({
         where: { id },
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
         const duplicate = await this.prisma.motorKeyValueStore.findFirst({
           where: {
             keyName: dto.keyName ?? existing.keyName,
             categoryId: dto.categoryId ?? existing.categoryId,
           },
         });
         if (duplicate) {
           throw new RpcException({
             code: status.ALREADY_EXISTS,
             message: `Key name "${dto.keyName}" already exists in this category`,
           });
         }
       }
 
       return await this.prisma.motorKeyValueStore.update({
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
 
       throw new RpcException({
         code: status.INTERNAL,
         message: err.message || 'Internal server error',
       });
     }
   }
 
 
   async deletekeyValueStore(ids: string[] | string) {
 
    const idArray = Array.isArray(ids) ? ids : [ids];

  const existing = await this.prisma.motorKeyValueStore.findMany({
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
      message: `Motor Key Value Store with IDs ${notFoundIds.join(', ')} not found or already deleted`,
    });
  }

  // Soft delete instead of hard delete
  await this.prisma.motorKeyValueStore.updateMany({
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
