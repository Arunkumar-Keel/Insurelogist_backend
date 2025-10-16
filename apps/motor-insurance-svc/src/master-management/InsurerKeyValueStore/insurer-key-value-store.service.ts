import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateInsurerKeyValueStoreDto, UpdateInsurerKeyValueStoreDto } from '../model/dtos/insurer-key-value-store.dto';

@Injectable()
export class InsuranceKeyValueStoreService {
  constructor(private readonly prisma: PrismaService) {}

  async createStore(dto: CreateInsurerKeyValueStoreDto) {
    return this.prisma.insurerKeyValueStore.create({
      data: {
        iplInsurerId: dto.iplInsurerId,
        categoryId: dto.categoryId,
        iplId: dto.iplId,
        keyName: dto.keyName,
        insurerValueId: dto.insurerValueId,
        parentKeyId: dto.parentKeyId,
        sortOrder: dto.sortOrder ?? 0,
        active: dto.active ?? true,
        deleted: dto.deleted ?? false,
        createdBy: dto.createdBy,
        updatedBy: dto.updatedBy,
      },
    });
  }

  async getStore(id: string) {
    const store = await this.prisma.insurerKeyValueStore.findFirst({ where: { id } });
    if (!store) throw new NotFoundException(`Store with ID ${id} not found`);
    return store;
  }

  async updateStore(dto: { id: string } & UpdateInsurerKeyValueStoreDto) {
    const existing = await this.prisma.insurerKeyValueStore.findFirst({ where: { id: dto.id } });
    if (!existing) throw new NotFoundException(`Store with ID ${dto.id} not found`);

    return this.prisma.insurerKeyValueStore.update({
      where: { id: dto.id },
      data: {
        categoryId: dto.categoryId,
        iplId: dto.iplId,
        keyName: dto.keyName,
        insurerValueId: dto.insurerValueId,
        parentKeyId: dto.parentKeyId,
        sortOrder: dto.sortOrder,
        active: dto.active,
        deleted: dto.deleted,
        updatedBy: dto.updatedBy,
      },
    });
  }

 async listStores(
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
      const parentRelations = await this.prisma.insurerCategoryRelation.findMany({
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
      const distinctParents = await this.prisma.insurerCategoryRelation.findMany({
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

      const parentRelations = await this.prisma.insurerCategoryRelation.findMany({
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
    items = await this.prisma.insurerKeyValueStore.findMany({
      where,
      orderBy: { [sortBy]: sortOrder },
    });
    total = items.length;
  } else {
    [items, total] = await this.prisma.$transaction([
      this.prisma.insurerKeyValueStore.findMany({
        where,
        orderBy: { [sortBy]: sortOrder },
        take: parsedLimit,
        skip: (parsedPage - 1) * parsedLimit,
        include: {
          category: { select: { id: true, categoryName: true } },
          parent: { select: { id: true, keyName: true, iplId: true } },
        },
      }),
      this.prisma.insurerKeyValueStore.count({ where }),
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


  async deleteStore(id: string) {
    const existing = await this.prisma.insurerKeyValueStore.findFirst({ where: { id } });
    if (!existing) throw new NotFoundException(`Store with ID ${id} not found`);

    return this.prisma.insurerKeyValueStore.delete({ where: { id } });
  }
}
