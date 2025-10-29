import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import {
  CreateInsurerKeyValueStoreDto,
  UpdateInsurerKeyValueStoreDto,
} from '../model/dtos/insurer-key-value-store.dto';
import { DynamicGrpcValidationService } from '../../../../../libs/grpc/dynamic-grpc-validation.service';

@Injectable()
export class InsuranceKeyValueStoreService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly grpcValidator: DynamicGrpcValidationService,
  ) {}

  private async enrichStoreData(store: any) {
    const [gInsurerExists, categoryData, parentData] = await Promise.all([
      this.grpcValidator.verify(
        'masters',
        'GetInsurer',
        { id: store.gInsurerId },
        'insurer master',
        { returnData: true }
      ).catch(() => null),
      this.prisma.insurerKeyValueCategory.findUnique({
        where: { id: store.categoryId },
        select: { categoryName: true }
      }).catch(() => null),
      store.parentKeyId
        ? this.prisma.insurerKeyValueStore.findUnique({
            where: { id: store.parentKeyId },
            select: { keyName: true }
          }).catch(() => null)
        : Promise.resolve(null),
    ]);

    return {
      ...store,
      gInsurerName: gInsurerExists?.companyName || null,
      iKeyValueCategory: categoryData?.categoryName || null,
      iStoreParentKey: parentData?.keyName || null,
    };
  }

  async createStore(dto: CreateInsurerKeyValueStoreDto) {
    // Validate gInsurer via gRPC
    const gInsurerExists = await this.grpcValidator.verify(
      'masters',
      'GetInsurer',
      { id: dto.gInsurerId },
      'insurer master',
      { returnData: true }
    );

    const categoryExists = await this.prisma.insurerKeyValueCategory.findUnique({
      where: { id: dto.categoryId },
    });
    if (!categoryExists) {
      throw new NotFoundException(`Insurer category with ID ${dto.categoryId} not found`);
    }

    let parentExists : any = null;
    if (dto.parentKeyId) {
      parentExists = await this.prisma.insurerKeyValueStore.findUnique({
        where: { id: dto.parentKeyId },
      });
      if (!parentExists) {
        throw new NotFoundException(`Parent key with ID ${dto.parentKeyId} not found`);
      }
    }

    const create = await this.prisma.insurerKeyValueStore.create({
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

    return {
      ...create,
      gInsurerName: gInsurerExists.companyName || null,
      iKeyValueCategory: categoryExists.categoryName || null,
      iStoreParentKey: parentExists?.keyName || null,
    };
  }

  async getStore(id: string) {
    const store = await this.prisma.insurerKeyValueStore.findUnique({
      where: { id },
    });
    if (!store) throw new NotFoundException(`Store with ID ${id} not found`);
    
    return this.enrichStoreData(store);
  }

  async updateStore(dto: { id: string } & UpdateInsurerKeyValueStoreDto) {
    const existing = await this.prisma.insurerKeyValueStore.findUnique({
      where: { id: dto.id },
    });
    if (!existing) throw new NotFoundException(`Store with ID ${dto.id} not found`);

    // Validate category if provided
    if (dto.categoryId) {
      const categoryExists = await this.prisma.insurerKeyValueCategory.findUnique({
        where: { id: dto.categoryId },
      });
      if (!categoryExists) {
        throw new NotFoundException(`Insurer category with ID ${dto.categoryId} not found`);
      }
    }

    // Validate parent key if provided
    if (dto.parentKeyId) {
      const parentExists = await this.prisma.insurerKeyValueStore.findUnique({
        where: { id: dto.parentKeyId },
      });
      if (!parentExists) {
        throw new NotFoundException(`Parent key with ID ${dto.parentKeyId} not found`);
      }
    }

    const updated = await this.prisma.insurerKeyValueStore.update({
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

    return this.enrichStoreData(updated);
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

    // Enrich all items with additional data
    const enrichedItems = await Promise.all(
      items.map(item => this.enrichStoreData(item))
    );

    return {
      items: enrichedItems,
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