import { Injectable, NotFoundException, Res } from '@nestjs/common';
import { CreateAddonsDto, SearchAddonsDto, UpdateAddonsDto } from './dto/general-addon.dto';
import { generateIplId } from '@app/shared/utils/iplIdGenerator';
import { RpcException } from '@nestjs/microservices';
import { status } from '@grpc/grpc-js';
import { PrismaService } from '../../prisma/prisma.service';
import { buildQueryOptions } from '@app/shared/utils/query-utils';
import { RepositoryService } from '@app/shared/repositories/prisma.respository';
import { GeneralAddon, GeneralProductAddonMap } from '../general-coverage/interface/general-addon.interface';
import { ResponseFactory } from '@app/shared';
import { ResponseMessages } from '@app/shared/utils/response-messages';
import { GeneralKeyValueStore } from '../general-key-value-store/interface/general-key-value-store.interface';
import { GeneralKeyValueCategory } from '../general-key-value-category/interface/general-key-value-category.interface';

@Injectable()
export class GeneralAddonsService {
    private readonly repo: RepositoryService;
     
         constructor(private readonly prisma: PrismaService) {
             this.repo = new RepositoryService(prisma);
         }
 async createGeneralAddons(dto: CreateAddonsDto) {
  const existingAddon = await this.repo.findFirst<GeneralAddon>(
    'generalAddon',
    { name: dto.name, isDeleted: false }
  );

  if (existingAddon) {
    return ResponseFactory.conflict(
      ResponseMessages.GENERAL_ADDON.ALREADY_EXISTS
    );
  }

  if (!dto.productId) {
    return ResponseFactory.badRequest('Missing required field: productId');
  }

  const product = await this.repo.findFirst<GeneralKeyValueStore>(
    'generalKeyValueStore',
    { id: dto.productId, isDeleted: false }
  );

  if (!product) {
    return ResponseFactory.notFound(
      ResponseMessages.GENERAL_ADDON.PRODUCT_NOT_FOUND
    );
  }

  if (!dto.policyTypeId) {
    return ResponseFactory.badRequest('Missing required field: policyTypeId');
  }

  const policyType = await this.repo.findFirst<GeneralKeyValueStore>(
    'generalKeyValueStore',
    { id: dto.policyTypeId, isDeleted: false }
  );

  if (!policyType) {
    return ResponseFactory.notFound(
      ResponseMessages.GENERAL_ADDON.POLICY_NOTFOUND
    );
  }

  const addon = await this.repo.create<GeneralAddon, Partial<GeneralAddon>>(
    'generalAddon',
    {
      name: dto.name,
      description: dto.description,
      autoApply: dto.autoApply ?? false,
      mandatory: dto.mandatory ?? false,
      isActive: dto.isActive ?? true,
    }
  );

  await this.repo.create<GeneralProductAddonMap, Partial<GeneralProductAddonMap>>(
    'generalProductAddonMap',
    {
      productId: product.id,
      addonId: addon.id,
      policyTypeId: policyType.id,
    }
  );

  return addon
   
}


async getGeneralAddons(id: string) {
  const addon = await this.repo.findFirst<GeneralAddon>('generalAddon', {
    id,
    isDeleted: false,
  });

  if (!addon) {
    return ResponseFactory.notFound(`Addon with ID ${id} not found`);
  }
  const mapping = await this.repo.findFirst<GeneralProductAddonMap>(
    'generalProductAddonMap',
    { addonId: id }
  );

  let product: any = null;
  let category: any = null;
  if (mapping?.productId) {
    product = await this.repo.findFirst<GeneralKeyValueStore>(
      'generalKeyValueStore',
      { id: mapping.productId, isDeleted: false }
    );

    if (product?.categoryId) {
      category = await this.repo.findFirst<GeneralKeyValueCategory>(
        'generalKeyValueCategory',
        { id: product.categoryId, isDeleted: false }
      );
    }
  }

  let policyType: any = null;
  if (mapping?.policyTypeId) {
    policyType = await this.repo.findFirst<GeneralKeyValueStore>(
      'generalKeyValueStore',
      { id: mapping.policyTypeId, isDeleted: false }
    );
  }

  const response = {
    id: addon.id,
    name: addon.name,
    description: addon.description,
    autoApply: addon.autoApply,
    mandatory: addon.mandatory,
    isActive: addon.isActive,
    createdBy: addon.createdBy,
    updatedBy: addon.updatedBy,
    createdAt: addon.createdAt,
    updatedAt: addon.updatedAt,
    productId: mapping?.productId || null,
    policyTypeId: mapping?.policyTypeId || null,
    product: product
      ? {
          id: product.id,
          keyName: product.keyName,
          categoryId: product.categoryId,
          category: category
            ? {
                id: category.id,
                categoryName: category.categoryName,
                description: category.description,
                isActive: category.isActive,
                keyValues: category.keyValues,
              }
            : null,
        }
      : null,
    policyType: policyType
      ? {
          id: policyType.id,
          keyName: policyType.keyName,
        }
      : null,
  };
  return response;
}



async listGeneralAddons(
  page?: number,
  limit?: number,
  filters: Record<string, any> = {},
  sortBy: string = "name",
  sortOrder: "asc" | "desc" = "asc",
  searchTerm?: string,
  dropdown: boolean | string = false
): Promise<{
  items: any[];
  total: number;
  currentPage?: number;
  totalPages?: number;
  limit?: number;
}> {
  dropdown = dropdown === true || dropdown === "true";

  if (dropdown) {
    const { where, orderBy, select } = buildQueryOptions({
      entityName: "addon",
      filters,
      sortBy,
      sortOrder,
      searchTerm,
      dropdown: true,
    });

    const items = await this.repo.findAll<any>('generalAddon', { where, orderBy, select });

    return {
      items,
      total: items.length,
      currentPage: 0,
      totalPages: 0,
      limit: 0,
    };
  }

  const parsedPage = page && page > 0 ? Number(page) : 1;
  const parsedLimit = limit && limit > 0 ? Number(limit) : 10;
  const skip = (parsedPage - 1) * parsedLimit;

  // Base addon filters
  const { productId, policyTypeId, ...cleanBaseWhere } = buildQueryOptions({
    entityName: "addon",
    filters: { ...filters },
    sortBy,
    sortOrder,
    searchTerm,
    dropdown: false,
  }).where as any;

  const baseWhere: any = { ...cleanBaseWhere };

  // Fetch total count of addons matching base filters
  let allAddons = await this.repo.findAll<any>('generalAddon', {
    where: baseWhere,
    orderBy: { [sortBy]: sortOrder },
  });

  // Apply productId / policyTypeId filters via mapping table
  if (productId || policyTypeId) {
    const addonIds = allAddons.map(a => a.id);
    const mappingWhere: any = { addonId: { in: addonIds } };

    if (productId) mappingWhere.productId = productId;
    if (policyTypeId) mappingWhere.policyTypeId = policyTypeId;

    const filteredMappings = await this.repo.findAll<any>('generalProductAddonMap', {
      where: mappingWhere,
    });

    const filteredAddonIds = filteredMappings.map(m => m.addonId);
    allAddons = allAddons.filter(a => filteredAddonIds.includes(a.id));
  }

  const total = allAddons.length;

  // Pagination
  const paginatedAddons = allAddons.slice(skip, skip + parsedLimit);

  const addonIds = paginatedAddons.map(a => a.id);

  // Fetch mappings for paginated addons
  const mappings = await this.repo.findAll<any>('generalProductAddonMap', {
    where: { addonId: { in: addonIds } },
  });

  // Fetch products and policyTypes
  const productIds = mappings.map(m => m.productId).filter(Boolean);
  const policyTypeIds = mappings.map(m => m.policyTypeId).filter(Boolean);

  const products = await this.repo.findAll<any>('generalKeyValueStore', {
    where: { id: { in: productIds } },
  });

  const policyTypes = await this.repo.findAll<any>('generalKeyValueStore', {
    where: { id: { in: policyTypeIds } },
  });

  // Fetch categories
  const categoryIds = products.map(p => p.categoryId).filter(Boolean);
  const categories = await this.repo.findAll<any>('generalKeyValueCategory', {
    where: { id: { in: categoryIds } },
  });

  // Build response items
  const items = paginatedAddons.map(addon => {
    const mapping = mappings.find(m => m.addonId === addon.id);
    const product = mapping ? products.find(p => p.id === mapping.productId) : null;
    const category = product ? categories.find(c => c.id === product.categoryId) : null;
    const policyType = mapping ? policyTypes.find(p => p.id === mapping.policyTypeId) : null;

    return {
      id: addon.id,
      name: addon.name,
      description: addon.description,
      autoApply: addon.autoApply,
      mandatory: addon.mandatory,
      isActive: addon.isActive,
      createdBy: addon.createdBy,
      updatedBy: addon.updatedBy,
      createdAt: addon.createdAt,
      updatedAt: addon.updatedAt,
      productId: mapping?.productId ?? null,
      policyTypeId: mapping?.policyTypeId ?? null,
      product: product
        ? {
            id: product.id,
            keyName: product.keyName,
            categoryId: product.categoryId,
            category: category
              ? {
                  id: category.id,
                  categoryName: category.categoryName,
                  description: category.description,
                  isActive: category.isActive,
                  keyValues: category.keyValues,
                }
              : null,
          }
        : null,
      policyType: policyType
        ? {
            id: policyType.id,
            keyName: policyType.keyName,
          }
        : null,
    };
  });

  return {
    items,
    total,
    currentPage: parsedPage,
    totalPages: Math.ceil(total / parsedLimit),
    limit: parsedLimit,
  };
}



async updateGeneralAddons(id: string, dto: UpdateAddonsDto) {
  const existing = await this.repo.findFirst<GeneralAddon>('generalAddon', {
    id,
    isDeleted: false,
  });

  if (!existing) {
    return ResponseFactory.notFound(ResponseMessages.GENERAL_ADDON.NOT_FOUND);
  }
  const updatedAddon = await this.repo.update<GeneralAddon, Partial<GeneralAddon>>(
    'generalAddon',
    { id },
    {
      name: dto.name ?? existing.name,
      description: dto.description ?? existing.description,
      autoApply: dto.autoApply ?? existing.autoApply,
      mandatory: dto.mandatory ?? existing.mandatory,
      isActive: dto.isActive ?? existing.isActive,
      updatedAt: new Date(),
    }
  );
  if (dto.productId || dto.policyTypeId) {
    const mapping = await this.repo.findFirst<GeneralProductAddonMap>(
      'generalProductAddonMap',
      { addonId: id }
    );

    if (!mapping) {
      return ResponseFactory.notFound(ResponseMessages.GENERAL_ADDON.PRODUCT_NOT_FOUND);
    }

    const dataToUpdate: Partial<GeneralProductAddonMap> = {};

    if (dto.productId) {
      const product = await this.repo.findFirst<GeneralKeyValueStore>(
        'generalKeyValueStore',
        { id: dto.productId, isDeleted: false }
      );
      if (!product) {
        return ResponseFactory.notFound(
          ResponseMessages.GENERAL_ADDON.PRODUCT_NOT_FOUND
        );
      }
      dataToUpdate.productId = product.id;
    }

    if (dto.policyTypeId) {
      const policyType = await this.repo.findFirst<GeneralKeyValueStore>(
        'generalKeyValueStore',
        { id: dto.policyTypeId, isDeleted: false }
      );
      if (!policyType) {
        return ResponseFactory.notFound(
          ResponseMessages.GENERAL_ADDON.POLICY_NOTFOUND
        );
      }
      dataToUpdate.policyTypeId = policyType.id;
    }

    await this.repo.update<GeneralProductAddonMap, Partial<GeneralProductAddonMap>>(
      'generalProductAddonMap',
      { id: mapping.id },
      dataToUpdate
    );
  }

  return updatedAddon;
}





 async deleteGeneralAddons(ids: string[] | string) {
  const idArray = Array.isArray(ids) ? ids.filter(Boolean) : [ids].filter(Boolean);

  const existingAddons = await this.repo.findAll<GeneralAddon>(
    'generalAddon',
    { where: { id: { in: idArray }, isDeleted: false } }
  );

  if (!existingAddons.length) {
    return ResponseFactory.notFound('No active addons found for the given IDs.');
  }

  const foundIds = existingAddons.map(a => a.id);
  const notFoundIds = idArray.filter(id => !foundIds.includes(id));

  if (notFoundIds.length > 0) {
    return ResponseFactory.notFound(
      `Addons with IDs ${notFoundIds.join(', ')} not found or already deleted.`
    );
  }
  const mapped = await this.repo.findAll<GeneralProductAddonMap>(
    'generalProductAddonMap',
    { where: { addonId: { in: foundIds } } }
  );

  if (mapped.length > 0) {
    const mappedIds = [...new Set(mapped.map(m => m.addonId))];
    return ResponseFactory.conflict(
      `Cannot delete addons with IDs ${mappedIds.join(', ')} — they are linked to products or policy types.`
    );
  }

  await this.repo.updateMany(
    'generalAddon',
    { id: { in: foundIds } },
    { isDeleted: true, isActive: false, updatedAt: new Date() }
  );

  return ResponseFactory.success(
    { deletedAddons: foundIds.length },
    'Addons deleted successfully.'
  );
}




//   async GeneralAddonsSearch(dto: SearchAddonsDto) {
//   const { page = 1, limit = 10, search } = dto;
//   const skip = (page - 1) * limit;
//   const where: any = { deleted: false };

//   if (search && search.trim() !== '') {
//     const term = search.trim();
//     where.OR = [
//       { name: { contains: term, mode: 'insensitive' } },
//     ];
//   }

//   const [items, total] = await this.prisma.$transaction([
//     this.prisma.generalAddon.findMany({
//       skip,
//       take: limit,
//       where,
//       orderBy: { createdAt: 'desc' },
//     }),
//     this.prisma.generalAddon.count({ where }),
//   ]);

//   return { items, total, page, limit };
// }
}
