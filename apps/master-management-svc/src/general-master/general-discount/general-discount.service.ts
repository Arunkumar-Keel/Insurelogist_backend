import { Injectable } from '@nestjs/common';
import { generateIplId } from '@app/shared/utils/iplIdGenerator';
import { CreateGeneralDiscountDto, UpdateGeneralDiscountDto } from './dto/general-discount.dto';
import { RpcException } from '@nestjs/microservices';
import { status } from '@grpc/grpc-js';
import { PrismaService } from '../../prisma/prisma.service';
import { buildQueryOptions } from '@app/shared/utils/query-utils';
import { RepositoryService } from '@app/shared/repositories/prisma.respository';
import { ResponseFactory } from '@app/shared';
import { GeneralKeyValueStore } from '../general-key-value-store/interface/general-key-value-store.interface';
import { GeneralDiscount, GeneralProductDiscountMap } from './interface/general-discount.interface';
import { ResponseMessages } from '@app/shared/utils/response-messages';

@Injectable()
export class GeneralDiscountService {
   private readonly repo: RepositoryService;
    
        constructor(private readonly prisma: PrismaService) {
            this.repo = new RepositoryService(prisma);
        }

 async createGeneralDiscount(dto: CreateGeneralDiscountDto) {
  const existingDiscount = await this.repo.findFirst<GeneralDiscount>(
    'generalDiscount',
    { name: dto.name, isDeleted: false },
  );

  if (existingDiscount) {
    return ResponseFactory.conflict(
ResponseMessages.GENERAL_DISCOUNT.ALREADY_EXISTS    );
  }

  let product: GeneralKeyValueStore | null = null;
  let policyType: GeneralKeyValueStore | null = null;

  if (dto.productId) {
    [product, policyType] = await Promise.all([
      this.repo.findFirst<GeneralKeyValueStore>('generalKeyValueStore', {
        id: dto.productId,
        isDeleted: false,
      }),
      this.repo.findFirst<GeneralKeyValueStore>('generalKeyValueStore', {
        id: dto.policyTypeId,
        isDeleted: false,
      }),
    ]);

    if (!product) {
      return ResponseFactory.notFound(
ResponseMessages.GENERAL_DISCOUNT.PRODUCT_NOT_FOUND      );
    }

    if (!policyType) {
      return ResponseFactory.notFound(
ResponseMessages.GENERAL_DISCOUNT.POLICY_NOTFOUND      );
    }
  }

  const discount = await this.repo.create<GeneralDiscount, Partial<GeneralDiscount>>(
    'generalDiscount',
    {
      name: dto.name,
      description: dto.description,
      maxLimit: dto.maxLimit,
      autoApply: dto.autoApply ?? false,
      mandatory: dto.mandatory ?? false,
      isActive: dto.isActive ?? true,
    }
  );

  if (product && policyType) {
    await this.repo.create<GeneralProductDiscountMap, Partial<GeneralProductDiscountMap>>(
      'generalProductDiscountMap',
      {
        productId: product.id,
        discountId: discount.id,
        policyTypeId: policyType.id,
      }
    );
  }

  return discount;
}



 

 async getGeneralDiscount(id: string) {
  const discount = await this.repo.findFirst<GeneralDiscount>('generalDiscount', {
    id,
    isDeleted: false,
  });

  if (!discount) {
    return ResponseFactory.notFound(ResponseMessages.GENERAL_DISCOUNT.NOT_FOUND);
  }

  let product: GeneralKeyValueStore | null = null;
  let policyType: GeneralKeyValueStore | null = null;

  const mapping = await this.repo.findFirst<GeneralProductDiscountMap>(
    'generalProductDiscountMap',
    { discountId: discount.id, isDeleted: false }
  );

  if (mapping) {
    if (mapping.productId) {
      product = await this.repo.findFirst<GeneralKeyValueStore>(
        'generalKeyValueStore',
        { id: mapping.productId, isDeleted: false }
      );
    }

    if (mapping.policyTypeId) {
      policyType = await this.repo.findFirst<GeneralKeyValueStore>(
        'generalKeyValueStore',
        { id: mapping.policyTypeId, isDeleted: false }
      );
    }
  }

  return {
    ...discount,
    product: product
      ? {
          id: product.id,
          keyName: product.keyName,
          categoryId: product.categoryId ?? null,
        }
      : null,
    policyType: policyType
      ? {
          id: policyType.id,
          keyName: policyType.keyName,
        }
      : null,
  };
}



async listGeneralDiscounts({
  page = 1,
  limit = 10,
  filters = {},
  sortBy = "name",
  sortOrder = "asc",
  searchTerm,
  dropdown = false,
}: {
  page?: number;
  limit?: number;
  filters?: Record<string, any>;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
  searchTerm?: string;
  dropdown?: boolean;
}) {
  const parsedPage = Number(page) > 0 ? Number(page) : 1;
  const parsedLimit = Number(limit) > 0 ? Number(limit) : 10;
  const skip = (parsedPage - 1) * parsedLimit;

  const { productId, policyTypeId, ...cleanFilters } = filters;
  if (!dropdown) cleanFilters.isDeleted = false;

  const total = await this.repo.count("generalDiscount", cleanFilters);
  let discounts = await this.repo.findAll<GeneralDiscount>("generalDiscount", {
    where: cleanFilters,
    orderBy: { [sortBy]: sortOrder },
    skip: dropdown ? 0 : skip,
    take: dropdown ? undefined : parsedLimit,
  });

  if (discounts.length === 0) {
    return { items: [], total: 0, currentPage: parsedPage, totalPages: 0, limit: parsedLimit };
  }

  const discountIds = discounts.map(d => d.id);

  let mappings: GeneralProductDiscountMap[] = await this.repo.findAll<GeneralProductDiscountMap>(
    "generalProductDiscountMap",
    {
      where: {
        discountId: { in: discountIds },
        ...(productId && { productId }),
        ...(policyTypeId && { policyTypeId }),
      },
    }
  );

  if (productId || policyTypeId) {
    const validDiscountIds = mappings.map(m => m.discountId);
    discounts = discounts.filter(d => validDiscountIds.includes(d.id));
  }

  const productIds = mappings.map(m => m.productId).filter(Boolean);
  const policyTypeIds = mappings.map(m => m.policyTypeId).filter(Boolean);

  const products = productIds.length
    ? await this.repo.findAll<GeneralKeyValueStore>("generalKeyValueStore", {
        where: { id: { in: productIds }, isDeleted: false },
      })
    : [];

  const policyTypes = policyTypeIds.length
    ? await this.repo.findAll<GeneralKeyValueStore>("generalKeyValueStore", {
        where: { id: { in: policyTypeIds }, isDeleted: false },
      })
    : [];

  const items = discounts.map(discount => {
    const mapping = mappings.find(m => m.discountId === discount.id);
    const product = mapping ? products.find(p => p.id === mapping.productId) : null;
    const policyType = mapping ? policyTypes.find(p => p.id === mapping.policyTypeId) : null;

    return {
      ...discount,
      productId: mapping?.productId ?? null,
      policyTypeId: mapping?.policyTypeId ?? null,
      product: product
        ? { id: product.id, keyName: product.keyName, categoryId: product.categoryId ?? null }
        : null,
      policyType: policyType ? { id: policyType.id, keyName: policyType.keyName } : null,
    };
  });

  return {
    items,
    total,
    currentPage: dropdown ? 0 : parsedPage,
    totalPages: dropdown ? 0 : Math.ceil(total / parsedLimit),
    limit: dropdown ? items.length : parsedLimit,
  };
}





async updateGeneralDiscount(id: string, dto: UpdateGeneralDiscountDto) {
  const existing = await this.repo.findFirst<GeneralDiscount>('generalDiscount', {
    id,
    isDeleted: false,
  });

  if (!existing) {
    return ResponseFactory.notFound(ResponseMessages.GENERAL_DISCOUNT.NOT_FOUND);
  }

  if (dto.name && dto.name !== existing.name) {
    const allWithName = await this.repo.findAll<GeneralDiscount>('generalDiscount', {
      where: { name: dto.name, isDeleted: false },
    });
    const duplicate = allWithName.find(d => d.id !== id);
    if (duplicate) {
      return ResponseFactory.conflict(ResponseMessages.GENERAL_DISCOUNT.ALREADY_EXISTS);
    }
  }

  const updatedDiscount = await this.repo.update<GeneralDiscount, Partial<GeneralDiscount>>(
    'generalDiscount',
    { id },
    {
      name: dto.name ?? existing.name,
      description: dto.description ?? existing.description,
      maxLimit: dto.maxLimit ?? existing.maxLimit,
      autoApply: dto.autoApply ?? existing.autoApply,
      mandatory: dto.mandatory ?? existing.mandatory,
      isActive: dto.isActive ?? existing.isActive,
      updatedAt: new Date(),
    }
  );

  if (dto.productId || dto.policyTypeId) {
    const mapping = await this.repo.findFirst<GeneralProductDiscountMap>(
      'generalProductDiscountMap',
      { discountId: id }
    );

    if (!mapping) {
      return ResponseFactory.notFound(ResponseMessages.GENERAL_DISCOUNT.NOT_FOUND);
    }

    const dataToUpdate: Partial<GeneralProductDiscountMap> = {};

    if (dto.productId) {
      const product = await this.repo.findFirst<GeneralKeyValueStore>(
        'generalKeyValueStore',
        { id: dto.productId, isDeleted: false }
      );
      if (!product) return ResponseFactory.notFound(ResponseMessages.GENERAL_DISCOUNT.PRODUCT_NOT_FOUND);
      dataToUpdate.productId = product.id;
    }

    if (dto.policyTypeId) {
      const policyType = await this.repo.findFirst<GeneralKeyValueStore>(
        'generalKeyValueStore',
        { id: dto.policyTypeId, isDeleted: false }
      );
      if (!policyType) return ResponseFactory.notFound(ResponseMessages.GENERAL_DISCOUNT.POLICY_NOTFOUND);
      dataToUpdate.policyTypeId = policyType.id;
    }

    await this.repo.update<GeneralProductDiscountMap, Partial<GeneralProductDiscountMap>>(
      'generalProductDiscountMap',
      { id: mapping.id },
      dataToUpdate
    );
  }

  return updatedDiscount;
}

async deleteGeneralDiscount(ids: string[] | string) {
  const idArray = Array.isArray(ids) ? ids.filter(Boolean) : [ids].filter(Boolean);

  const existing = await this.repo.findAll<GeneralDiscount>(
    'generalDiscount',
    { where: { id: { in: idArray }, isDeleted: false } }
  );

  if (!existing.length) {
    return ResponseFactory.notFound('No active discounts found for the given IDs.');
  }

  const foundIds = existing.map(d => d.id);
  const notFoundIds = idArray.filter(id => !foundIds.includes(id));

  if (notFoundIds.length > 0) {
    return ResponseFactory.notFound(
      `Discounts with IDs ${notFoundIds.join(', ')} not found or already deleted.`
    );
  }

  const mappings = await this.repo.findAll<GeneralProductDiscountMap>(
    'generalProductDiscountMap',
    { where: { discountId: { in: foundIds } } }
  );

  await this.repo.updateMany(
    'generalDiscount',
    { id: { in: foundIds } },
    { isDeleted: true, isActive: false, updatedAt: new Date() }
  );

  if (mappings.length > 0) {
    const mappingIds = mappings.map(m => m.id);
    await this.repo.deleteMany('generalProductDiscountMap', { id: { in: mappingIds } });
  }

  
}


}