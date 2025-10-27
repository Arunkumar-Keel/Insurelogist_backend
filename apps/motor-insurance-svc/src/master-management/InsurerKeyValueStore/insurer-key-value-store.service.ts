import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import {
  CreateInsurerKeyValueStoreDto,
  UpdateInsurerKeyValueStoreDto,
} from '../model/dtos/insurer-key-value-store.dto';

@Injectable()
export class InsuranceKeyValueStoreService {
  constructor(private readonly prisma: PrismaService) {}

  async createStore(dto: CreateInsurerKeyValueStoreDto) {
    return this.prisma.insurerKeyValueStore.create({
      data: {
        gInsurerId: dto.gInsurerId,
        categoryId: dto.categoryId,
        baseKvsId: dto.baseKvsId,
        keyName: dto.keyName,
        code: dto.code,
        parentKeyId: dto.parentKeyId || null,
        isActive: dto.isActive ?? true,
        isDeleted: dto.isDeleted ?? false,
        createdBy: dto.createdBy,
      },
    });
  }

  async getStore(id: string) {
    const store = await this.prisma.insurerKeyValueStore.findUnique({
      where: { id },
    });
    if (!store) throw new NotFoundException(`Store with ID ${id} not found`);
    return store;
  }

  async updateStore(dto: { id: string } & UpdateInsurerKeyValueStoreDto) {
    const existing = await this.prisma.insurerKeyValueStore.findUnique({
      where: { id: dto.id },
    });
    if (!existing) throw new NotFoundException(`Store with ID ${dto.id} not found`);

    return this.prisma.insurerKeyValueStore.update({
      where: { id: dto.id },
      data: {
        categoryId: dto.categoryId,
        baseKvsId: dto.baseKvsId,
        keyName: dto.keyName,
        code: dto.code,
        parentKeyId: dto.parentKeyId,
        isActive: dto.isActive,
        isDeleted: dto.isDeleted,
        updatedBy: dto.updatedBy,
      },
    });
  }

  async listStores(
    page: number,
    limit: number,
    filters: Record<string, any> = {},
    sortBy: string = 'createdAt',
    sortOrder: 'asc' | 'desc' = 'desc',
    searchTerm?: string,
    dropdown: boolean = false,
    parent?: boolean,
  ) {
    const parsedPage = page > 0 ? Number(page) : 1;
    const parsedLimit = limit > 0 ? Number(limit) : 10;

    const where: any = {
      ...(filters.categoryId ? { categoryId: filters.categoryId } : {}),
      ...(filters.gInsurerId ? { gInsurerId: filters.gInsurerId } : {}),
      ...(filters.parentKeyId ? { parentKeyId: filters.parentKeyId } : {}),
      ...(filters.isActive !== undefined ? { isActive: filters.isActive } : {}),
      ...(filters.isDeleted !== undefined ? { isDeleted: filters.isDeleted } : {}),
      ...(filters.createdBy ? { createdBy: filters.createdBy } : {}),
      ...(filters.updatedBy ? { updatedBy: filters.updatedBy } : {}),
      ...(searchTerm
        ? { keyName: { contains: searchTerm, mode: 'insensitive' } }
        : {}),
    };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.insurerKeyValueStore.findMany({
        where,
        orderBy: { [sortBy]: sortOrder },
        take: dropdown ? undefined : parsedLimit,
        skip: dropdown ? undefined : (parsedPage - 1) * parsedLimit,
      }),
      this.prisma.insurerKeyValueStore.count({ where }),
    ]);

    return {
      items,
      total,
      currentPage: parsedPage,
      totalPages: Math.ceil(total / parsedLimit),
      limit: parsedLimit,
    };
  }

  async bulkDeleteStores(ids: string[]) {
    if (!ids || ids.length === 0) {
      throw new NotFoundException('No IDs provided for deletion');
    }

    const deleted = await this.prisma.insurerKeyValueStore.deleteMany({
      where: { id: { in: ids } },
    });

    return {
      message: `${deleted.count} record(s) deleted successfully`,
      deletedCount: deleted.count,
    };
  }
}
