import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import {
  CreateInsurerKeyValueStoreDto,
  UpdateInsurerKeyValueStoreDto,
} from '../model/dtos/insurer-key-value-store.dto';
import { DynamicGrpcValidationService } from '../../../../../libs/grpc/dynamic-grpc-validation.service';
import { RepositoryService } from '@app/shared/repositories/prisma.respository';
import { InsurerKeyValueStore } from './interface/insurer-key-value-store.interface';
import { buildQueryOptions } from '@app/shared/utils/query-utils';
import { InsurerCategoryRelation, InsurerKeyValueCategory } from '../InsurerKeyValueCategory/interface/insurer-key-value-category.interface';

@Injectable()
export class InsuranceKeyValueStoreService {
    private readonly repo: RepositoryService;
  
  constructor(
    private readonly prisma: PrismaService,
    private readonly grpcValidator: DynamicGrpcValidationService,
  ) {this.repo = new RepositoryService(prisma);}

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
    try{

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
  }catch(error){
    console.log(error,"error")
  }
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
      const parentKeyValue = await this.repo.findFirst<InsurerKeyValueStore>(
        'insurerKeyValueStore',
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
      const relations = await this.repo.findAll<InsurerCategoryRelation>(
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
          entityName: 'insurerkeyvaluecategory',
          dropdown: true,
        });
  
        const items = await this.repo.findAll('insurerkeyvaluecategory', {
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
      const paginated = await this.repo.findAllPaginated<InsurerKeyValueCategory>(
        'insurerKeyValueCategory',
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
        entityName: 'insurerKeyValueStore',
        dropdown: true,
      });
  
      items = await this.repo.findAll('insurerKeyValueStore', {
        where,
        select,
        orderBy: { [sortBy]: sortOrder },
      });
      total = items.length;
    } else {
      const paginated = await this.repo.findAllPaginated<InsurerKeyValueStore>(
        'insurerKeyValueStore',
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