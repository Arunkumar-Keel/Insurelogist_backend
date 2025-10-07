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
      const category = await this.prisma.generalKeyValueCategory.findUnique({
        where: { id: dto.categoryId, deleted: false },
      });
      if (!category) {
        throw new RpcException({
          code: Status.NOT_FOUND,
          message: `Category with ID ${dto.categoryId} not found`,
        });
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
      // Prisma unique constraint violation
      if (err.code === 'P2002') {
        throw new RpcException({
          code: status.ALREADY_EXISTS,
          message: `Key name "${dto.keyName}" already exists in this category`,
        });
      }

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

  async listGeneralKeyValueStore() {
    const stores = await this.prisma.generalKeyValueStore.findMany({
      where: { deleted: false },
      include: {
        category: true, 
      },
    });

    // Don't throw error if no stores found - return empty array
    const items = stores.map((store) => ({
      id: store.id,
      categoryId: store.categoryId,
      keyName: store.keyName,
      parentKeyId: store.parentKeyId,
      sortOrder: store.sortOrder,
      active: store.active,
      category: store.category
        ? { id: store.category.id, categoryName: store.category.categoryName }
        : null,
    }));

    return { items };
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
    page: number = 1,
    limit: number = 10,
    filters: Record<string, any> = {}
  ) {
    const skip = (page - 1) * limit;

    const where: any = { deleted: false };

    // Apply filters
    if (filters.keyName) {
      where.keyName = { contains: filters.keyName, mode: 'insensitive' };
    }
    if (filters.categoryId) {
      where.categoryId = filters.categoryId.trim();
    }
    if (filters.active !== undefined) where.active = filters.active;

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
      totalItems: total,
      currentPage: page,
      totalPages: Math.ceil(total / limit)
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

  async deleteGeneralKeyValueStore(id: string) {
    const existing = await this.prisma.generalKeyValueStore.findUnique({
      where: { id, deleted: false },
    });

    if (!existing) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: `KeyValue Store with ID ${id} not found`,
      });
    }

    // Soft delete instead of hard delete
    await this.prisma.generalKeyValueStore.update({
      where: { id },
      data: { deleted: true },
    });

    return { message: `KeyValue Store with ID ${id} deleted successfully` };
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