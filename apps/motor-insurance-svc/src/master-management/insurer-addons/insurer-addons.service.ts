import { Injectable } from '@nestjs/common';
import { RpcException } from '@nestjs/microservices';
import { status } from '@grpc/grpc-js/build/src';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateAddonsDto, UpdateAddonsDto } from './dto/insurer-addon.dto';
import { DynamicGrpcValidationService } from '../../../../../libs/grpc/dynamic-grpc-validation.service';
import { RepositoryService } from '@app/shared/repositories/prisma.respository';
import { ResponseFactory } from '@app/shared';
import { ResponseMessages } from '@app/shared/utils/response-messages';
import { InsurerAddon, InsurerProductAddonMap } from './interface/insurer-addon.interface';
import { buildQueryOptions, DROPDOWN_FIELDS } from '@app/shared/utils/query-utils';

@Injectable()
export class InsurerAddonsService {
  private readonly repo: RepositoryService;
  
  constructor(
   private readonly prisma: PrismaService,
    private readonly grpcValidator: DynamicGrpcValidationService,
  ) {    this.repo = new RepositoryService(prisma)
}

 async CreateInsurerAddon(dto: CreateAddonsDto) {
  try {
    // --- Validate insurer ---
    const insurer = await this.grpcValidator.verify(
      'masters',
      'GetInsurer',
      { id: dto.gInsurerId },
      'insurer master',
      { returnData: true },
    );

    // --- Validate general addon ---
    const generalAddon = await this.grpcValidator.verify(
      'masters',
      'GetGeneralAddons',
      { id: dto.gAddonId },
      'general addons',
      { returnData: true },
    );

    if (generalAddon.gInsurerId !== dto.gInsurerId) {
      return ResponseFactory.badRequest(
        `Addon does not belong to the selected insurer. Expected insurerId ${generalAddon.gInsurerId}, received ${dto.gInsurerId}`
      );
    }

    const existing = await this.prisma.insurerAddon.findFirst({
      where: {
        isDeleted: false,
        OR: [{ name: dto.name }, { code: dto.code }],
      },
    });

    if (existing) {
      return ResponseFactory.conflict(
        ResponseMessages.INSURER_ADDON.ALREADY_EXISTS
      );
    }

    if (!dto.gProductId) {
      return ResponseFactory.badRequest('Missing required field: productId');
    }

    const product = await this.grpcValidator.verify(
      'masters',
      'getGeneralKeyValueStore',
      { id: dto.gProductId },
      'general product',
      { returnData: true },
    );

    if (!product) {
      return ResponseFactory.notFound(
        ResponseMessages.INSURER_ADDON.PRODUCT_NOT_FOUND,
      );
    }
   

    if (!dto.gPolicyTypeId) {
      return ResponseFactory.badRequest('Missing required field: policyTypeId');
    }

   const policyType = await this.grpcValidator.verify(
      'masters',
      'getGeneralKeyValueStore',
      { id: dto.gPolicyTypeId },
      'general policy type',
      { returnData: true },
    );

    if (!policyType) {
      return ResponseFactory.notFound(
        ResponseMessages.INSURER_ADDON.POLICY_NOTFOUND
      );
    }

    const addon = await this.repo.create<InsurerAddon, Partial<InsurerAddon>>(
      'insurerAddon',
      {
        name: dto.name,
        gInsurerId: dto.gInsurerId,
        gAddonId: dto.gAddonId,
        code: dto.code,
      },
    );

    await this.repo.create<InsurerProductAddonMap, Partial<InsurerProductAddonMap>>(
      'insurerAddonMap',
      {
        gProductId: product.id,
        iAddonId: addon.id,
        gPolicyTypeId: policyType.id,
      },
    );
    return addon;

  } catch (error) {
    throw new RpcException({
      code: status.INTERNAL,
      message: error.message || 'Failed to create insurer addon.',
    });
  }
}


   async getInsurerAddon(id: string) {
    try {
      const addon = await this.repo.findOne<InsurerAddon>('insurerAddon', { id });

      if (!addon) {
        throw new RpcException({
          code: status.NOT_FOUND,
          message: `Addon with ID ${id} not found.`,
        });
      }

      const mapping = await this.repo.findFirst<InsurerProductAddonMap>(
        'insurerAddonMap',
        { iAddonId: id, isDeleted: false },
      );

      const [insurer, generalAddon, product, policyType] = await Promise.all([
        this.grpcValidator.verify('masters', 'GetInsurer', { id: addon.gInsurerId }, 'insurer master', { returnData: true }),
        this.grpcValidator.verify('masters', 'GetGeneralAddons', { id: addon.gAddonId }, 'general addons', { returnData: true }),
        mapping?.gProductId
          ? this.grpcValidator.verify('masters', 'GetGeneralKeyValueStore', { id: mapping.gProductId }, 'general product', { returnData: true })
          : null,
        mapping?.gPolicyTypeId
          ? this.grpcValidator.verify('masters', 'GetGeneralKeyValueStore', { id: mapping.gPolicyTypeId }, 'general policy type', { returnData: true })
          : null,
      ]);
  console.log('producttttttt', product);
  
      return {
        ...addon,
        gInsurerName: insurer?.companyName || null,
        gAddonName: generalAddon?.name || null,
        gProductId: product?.id || null,
        gProductName: product?.keyName || null,
        gPolicyTypeId: policyType?.id || null,
        gPolicyTypeName: policyType?.keyName || null,
      };
    } catch (error) {
      throw new RpcException({
        code: status.INTERNAL,
        message: error.message || 'Failed to fetch insurer addon.',
      });
    }
  }


async updateInsurerAddon(id: string, dto: UpdateAddonsDto) {
  try {
    const existing = await this.repo.findOne<InsurerAddon>('insurerAddon', { id });
    if (!existing || existing.isDeleted) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: `Addon with ID ${id} not found.`,
      });
    }

    let insurer: any = null;
    if (dto.gInsurerId && dto.gInsurerId !== existing.gInsurerId) {
      insurer = await this.grpcValidator.verify(
        'masters',
        'GetInsurer',
        { id: dto.gInsurerId },
        'insurer master',
        { returnData: true },
      );
    }

    let generalAddon: any = null;
    if (dto.gAddonId && dto.gAddonId !== existing.gAddonId) {
      generalAddon = await this.grpcValidator.verify(
        'masters',
        'GetGeneralAddons',
        { id: dto.gAddonId },
        'general addons',
        { returnData: true },
      );

      if (
        generalAddon.gInsurerId &&
        dto.gInsurerId &&
        generalAddon.gInsurerId !== dto.gInsurerId
      ) {
        throw new RpcException({
          code: status.INVALID_ARGUMENT,
          message: `Addon does not belong to the selected insurer. Expected insurerId ${generalAddon.gInsurerId}, received ${dto.gInsurerId}`,
        });
      }
    }

    let product: any = null;
    if (dto.gProductId) {
      product = await this.grpcValidator.verify(
        'masters',
        'getGeneralKeyValueStore',
        { id: dto.gProductId },
        'product master',
        { returnData: true },
      );
    }

    let policyType: any = null;
    if (dto.gPolicyTypeId) {
      policyType = await this.grpcValidator.verify(
        'masters',
        'getGeneralKeyValueStore',
        { id: dto.gPolicyTypeId },
        'policy type master',
        { returnData: true },
      );
    }

    if (dto.name || dto.code) {
      const duplicates = await this.repo.findAll<InsurerAddon>('insurerAddon', {
        where: {
          isDeleted: false,
          OR: [
            ...(dto.name ? [{ name: dto.name }] : []),
            ...(dto.code ? [{ code: dto.code }] : []),
          ],
        },
      });

      const duplicate = duplicates.find((d) => d.id !== id);
      if (duplicate) {
        throw new RpcException({
          code: status.ALREADY_EXISTS,
          message: 'Addon with the same name or code already exists.',
        });
      }
    }

    const { gProductId, gPolicyTypeId, ...cleanDto } = dto;

    const updated = await this.repo.update<InsurerAddon, Partial<InsurerAddon>>(
      'insurerAddon',
      { id },
      { ...cleanDto, updatedAt: new Date() },
    );

    if (gProductId || gPolicyTypeId) {
      const existingMap = await this.repo.findFirst<InsurerProductAddonMap>(
        'insurerAddonMap',
        { iAddonId: id, isDeleted: false },
      );

      if (existingMap) {
        await this.repo.update<InsurerProductAddonMap, Partial<InsurerProductAddonMap>>(
          'insurerAddonMap',
          { id: existingMap.id },
          {
            gProductId: gProductId ?? existingMap.gProductId,
            gPolicyTypeId: gPolicyTypeId ?? existingMap.gPolicyTypeId,
            updatedAt: new Date(),
          },
        );
      } else if (gProductId && gPolicyTypeId) {
        await this.repo.create<InsurerProductAddonMap, Partial<InsurerProductAddonMap>>(
          'insurerAddonMap',
          {
            iAddonId: id,
            gProductId,
            gPolicyTypeId,
          },
        );
      }
    }

    const [resolvedInsurer, resolvedAddon] = await Promise.all([
      dto.gInsurerId
        ? this.grpcValidator.verify(
            'masters',
            'GetInsurer',
            { id: dto.gInsurerId },
            'insurer master',
            { returnData: true },
          )
        : insurer || null,

      dto.gAddonId
        ? this.grpcValidator.verify(
            'masters',
            'GetGeneralAddons',
            { id: dto.gAddonId },
            'general addons',
            { returnData: true },
          )
        : generalAddon || null,
    ]);

    return {
      id: updated.id,
      name: updated.name,
      code: updated.code,
      gInsurerId: updated.gInsurerId,
      gAddonId: updated.gAddonId,
      isActive: updated.isActive,
      isDeleted: updated.isDeleted,
      gInsurerName: resolvedInsurer?.companyName || null,
      gAddonName: resolvedAddon?.name || null,
      gProductName: product?.name || null,
      gPolicyTypeName: policyType?.name || null,
    };
  } catch (error) {
    throw new RpcException({
      code: status.INTERNAL,
      message: error.message || 'Failed to update insurer addon.',
    });
  }
}




async listInsurerAddons({
  page = 1,
  limit = 10,
  filters = {},
  sortBy = 'createdAt',
  sortOrder = 'desc',
  searchTerm,
  dropdown = false,
}: {
  page?: number;
  limit?: number;
  filters?: Record<string, any>;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  searchTerm?: string;
  dropdown?: boolean;
}) {
  try {
    // --- Build base query ---
    const queryOptions = buildQueryOptions({
      entityName: 'insurerAddon',
      filters,
      searchTerm,
      sortBy,
      sortOrder,
      page,
      limit,
      dropdown,
      deletedField: 'isDeleted',
    });

    const { dropdown: _unused, ...repoQuery } = queryOptions;

    const selectFields = dropdown
      ? Object.fromEntries((DROPDOWN_FIELDS['insurerAddon'] || []).map(f => [f, true]))
      : repoQuery.select ?? {
          id: true,
          name: true,
          code: true,
          gInsurerId: true,
          gAddonId: true,
          isActive: true,
          isDeleted: true,
          createdAt: true,
          updatedAt: true,
        };

    // --- Dropdown mode ---
    if (dropdown) {
      const items = await this.repo.findAll<any>('insurerAddon', {
        where: repoQuery.where,
        orderBy: repoQuery.orderBy,
        select: selectFields,
      });

      return {
        items,
        totalItems: items.length,
        currentPage: 1,
        totalPages: 1,
        limit: items.length,
      };
    }
console.log(filters,"kmknnk")
    // --- Fetch paginated insurer addons ---
    const [addons, total] = await this.repo.runInTransaction(async () => [
      await this.repo.findAll<any>('insurerAddon', {
        where: repoQuery.where,
        skip: repoQuery.skip,
        take: repoQuery.take,
        orderBy: repoQuery.orderBy,
        select: selectFields,
      }),
      await this.repo.count('insurerAddon', repoQuery.where),
    ]);

    if (!addons.length) {
      return {
        items: [],
        totalItems: 0,
        currentPage: page,
        totalPages: 0,
        limit,
      };
    }

    // --- Fetch addon-product-policy mappings ---
    const addonIds = addons.map(a => a.id);
    const addonMaps = await this.repo.findAll<InsurerProductAddonMap>('insurerAddonMap', {
      where: { iAddonId: { in: addonIds }, isDeleted: false },
      select: { iAddonId: true, gProductId: true, gPolicyTypeId: true },
    });

    // --- Collect unique related IDs ---
    const gInsurerIds = [...new Set(addons.map(a => a.gInsurerId).filter(Boolean))];
    const gAddonIds = [...new Set(addons.map(a => a.gAddonId).filter(Boolean))];
    const gProductIds = [...new Set(addonMaps.map(m => m.gProductId).filter(Boolean))];
    const gPolicyTypeIds = [...new Set(addonMaps.map(m => m.gPolicyTypeId).filter(Boolean))];

    // --- Fetch related masters via GRPC in parallel ---
    const [insurers, addonsMaster, products, policyTypes] = await Promise.all([
      Promise.all(gInsurerIds.map(id =>
        this.grpcValidator.verify('masters', 'GetInsurer', { id }, 'insurer master', { returnData: true }).catch(() => null)
      )),
      Promise.all(gAddonIds.map(id =>
        this.grpcValidator.verify('masters', 'GetGeneralAddons', { id }, 'general addons', { returnData: true }).catch(() => null)
      )),
      Promise.all(gProductIds.map(id =>
        this.grpcValidator.verify('masters', 'getGeneralKeyValueStore', { id }, 'general product', { returnData: true }).catch(() => null)
      )),
      Promise.all(gPolicyTypeIds.map(id =>
        this.grpcValidator.verify('masters', 'getGeneralKeyValueStore', { id }, 'general policy type', { returnData: true }).catch(() => null)
      )),
    ]);    

    // --- Map data with master info ---
    const mappedItems = addons.map(addon => {
      const mapEntry = addonMaps.find(m => m.iAddonId === addon.id);
      const insurer = insurers.find(i => i && i.id === addon.gInsurerId);
      const addonMaster = addonsMaster.find(a => a && a.id === addon.gAddonId);
      const product = products.find(p => p && p.id === mapEntry?.gProductId);
      const policyType = policyTypes.find(pt => pt && pt.id === mapEntry?.gPolicyTypeId);
        
      return {
        ...addon,
        gInsurerName: insurer?.companyName ?? null,
        gAddonName: addonMaster?.name ?? null,
        gProductId: mapEntry?.gProductId ?? null,
        gProductName: product?.keyName ?? null,
        gPolicyTypeId: mapEntry?.gPolicyTypeId ?? null,
        gPolicyTypeName: policyType?.keyName ?? null,
        createdAt: addon.createdAt?.toISOString() ?? null,
        updatedAt: addon.updatedAt?.toISOString() ?? null,
      };
    });

    const totalPages = repoQuery.take ? Math.ceil(total / repoQuery.take) : 1;

    return {
      items: mappedItems,
      totalItems: total,
      currentPage: page,
      totalPages,
      limit,
    };
  } catch (error) {
    throw new RpcException({
      code: status.INTERNAL,
      message: error.message || 'Failed to list insurer addons.',
    });
  }
}

 async deleteInsurerAddons(ids: string[] | string) {
  const idArray = Array.isArray(ids) ? ids : [ids];

  const existing = await this.prisma.insurerAddon.findMany({
    where: { id: { in: idArray }, isDeleted: false },
  });

  const foundIds = existing.map((a) => a.id);
  const notFound = idArray.filter((id) => !foundIds.includes(id));

  if (notFound.length) {
    throw new RpcException({
      code: status.NOT_FOUND,
      message: `Addon(s) with ID(s) ${notFound.join(', ')} not found or already deleted.`,
    });
  }

  await this.prisma.insurerAddonMap.updateMany({
    where: { iAddonId: { in: foundIds }, isDeleted: false },
    data: { isDeleted: true },
  });

  await this.prisma.insurerAddon.updateMany({
    where: { id: { in: foundIds } },
    data: { isDeleted: true },
  });

  return { deletedCount: foundIds.length };
}

}
