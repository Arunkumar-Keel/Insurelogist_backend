import { Inject, Injectable } from '@nestjs/common';
import { CreateAddonsDto, UpdateAddonsDto } from './dto/general-addon.dto';
import { PrismaService } from '../../prisma/prisma.service';
import { RepositoryService } from '@app/shared/repositories/prisma.respository';
import { GeneralAddon, GeneralProductAddonMap } from '../general-coverage/interface/general-addon.interface';
import { ResponseFactory } from '@app/shared';
import { ResponseMessages } from '@app/shared/utils/response-messages';
import { GeneralKeyValueStore } from '../general-key-value-store/interface/general-key-value-store.interface';
import { GeneralKeyValueCategory } from '../general-key-value-category/interface/general-key-value-category.interface';
import { AuditPublisher } from '@app/shared/audit-log/audit-publisher';
import type { Logger } from 'pino';

@Injectable()
export class GeneralAddonsService {
  private readonly repo: RepositoryService;

  constructor(private readonly prisma: PrismaService,
    private readonly auditHelper: AuditPublisher,
    @Inject('LOGGER') private readonly logger: Logger,
  ) {
    this.repo = new RepositoryService(prisma);
  }
  async createGeneralAddons(payload: { meta?: any } & CreateAddonsDto) {
    const { meta, ...dto } = payload;
    try {

      const existingAddon = await this.repo.findFirst<GeneralAddon>(
        'generalAddon',
        { name: dto.name, isDeleted: false }
      );

      if (existingAddon) {
        this.logger.warn(
          { action: 'CREATE_ADDON_DUPLICATE', addonName: dto.name },
          'Addon already exists'
        );

        await this.auditHelper.log({
          // entityTypeId: await this.entityTypeService.getEntityTypeId('generalAddon'),
          entityId: existingAddon.id,
          actionDesc: 'CREATE',
          sourceService: 'master-service',
          severity: 'WARN',
          metadata: { name: dto.name },
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
        });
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
      this.logger.info(
        { action: 'CREATE_ADDON_SUCCESS', addonId: addon.id, name: addon.name },
        'Addon created successfully'
      );

      await this.auditHelper.log({
        // entityTypeId: await this.entityTypeService.getEntityTypeId('generalAddon'),
        entityId: addon.id,
        actionDesc: 'CREATE',
        sourceService: 'master-service',
        severity: 'INFO',
        fullAfterData: addon,
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
      });

      return addon

    } catch (error) {
      this.logger.error(
        { action: 'CREATE_ADDON_ERROR', error: error.message, stack: error.stack },
        'Error occurred while creating addon'
      );

      await this.auditHelper.log({
        // entityTypeId: await this.entityTypeService.getEntityTypeId('generalAddon'),
        actionDesc: 'CREATE_ERROR',
        sourceService: 'master-service',
        severity: 'ERROR',
        metadata: { error: error.message, stack: error.stack },
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
      });

      throw error;
    }
  }

  async getGeneralAddons(id: string, meta?: any) {
    try {
      const addon = await this.repo.findFirst<GeneralAddon>('generalAddon', {
        id,
        isDeleted: false,
      });

      if (!addon) {
        this.logger.warn(
          { action: 'VIEW', addonId: id },
          `Addon with ID ${id} not found`
        );

        await this.auditHelper.log({
          // entityTypeId: await this.entityTypeService.getEntityTypeId('generalAddon'),
          entityId: id,
          actionDesc: 'VIEW',
          sourceService: 'master-service',
          severity: 'WARN',
          metadata: { message: `Addon with ID ${id} not found` },
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
        });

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
      this.logger.info(
        { action: 'GET_ADDON_SUCCESS', addonId: addon.id },
        `Fetched addon successfully`
      );

      await this.auditHelper.log({
        // entityTypeId: await this.entityTypeService.getEntityTypeId('generalAddon'),
        entityId: addon.id,
        actionDesc: 'VIEW',
        sourceService: 'master-service',
        severity: 'INFO',
        fullAfterData: response,
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
      });

      return response;
    } catch (error) {
      this.logger.error(
        { action: 'VIEW', addonId: id, error: error.message, },
      );

      await this.auditHelper.log({
        // entityTypeId: await this.entityTypeService.getEntityTypeId('generalAddon'),
        actionDesc: 'VIEW',
        sourceService: 'master-service',
        severity: 'ERROR',
        metadata: { error: error.message, },
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
      });

      throw error;
    }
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

    const parsedPage = page && page > 0 ? Number(page) : 1;
    const parsedLimit = limit && limit > 0 ? Number(limit) : 10;
    const skip = (parsedPage - 1) * parsedLimit;

    const { productId, policyTypeId, ...otherFilters } = filters;

    const where: any = {
      ...otherFilters,
      isDeleted: false,
    };

    if (searchTerm) {
      where.name = { contains: searchTerm, mode: "insensitive" };
    }

    if (productId || policyTypeId) {
      where.productMappings = {
        some: {
          isDeleted: false,
          ...(productId ? { productId } : {}),
          ...(policyTypeId ? { policyTypeId } : {}),
        },
      };
    }

    if (dropdown) {
      const items = await this.repo.findAll<any>('generalAddon', {
        where,
        orderBy: { [sortBy]: sortOrder },
        select: { id: true, name: true },
      });

      return {
        items,
        total: items.length,
        currentPage: 0,
        totalPages: 0,
        limit: 0,
      };
    }

    const total = await this.repo.getModel('generalAddon').count({
      where,
    });
    const paginatedAddons = await this.repo.findAll<any>('generalAddon', {
      where,
      orderBy: { [sortBy]: sortOrder },
      skip,
      take: parsedLimit,
      include: {
        productMappings: {
          where: { isDeleted: false },
          include: { product: true, policyType: true },
        },
      },
    });

    const items = paginatedAddons.map(addon => {
      const mapping = addon.productMappings[0];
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
        product: mapping?.product ?? null,
        policyType: mapping?.policyType ?? null,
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


  async updateGeneralAddons(id: string, dto: UpdateAddonsDto, meta?: any) {
    try {
      const existing = await this.repo.findFirst<GeneralAddon>('generalAddon', {
        id,
        isDeleted: false,
      });

      if (!existing) {
        this.logger.warn(
          { action: 'UPDATE_ADDON_NOT_FOUND', addonId: id },
          `Addon with ID ${id} not found`
        );

        await this.auditHelper.log({
          // entityTypeId: await this.entityTypeService.getEntityTypeId('generalAddon'),
          entityId: id,
          actionDesc: 'UPDATE',
          sourceService: 'master-service',
          severity: 'WARN',
          metadata: { message: 'Addon not found' },
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
        });

        return ResponseFactory.notFound(ResponseMessages.GENERAL_ADDON.NOT_FOUND);
      }
      if (dto.name && dto.name !== existing.name) {
        const duplicate = await this.repo.findFirst<GeneralAddon>('generalAddon', {
          name: dto.name,
          isDeleted: false,
        });

        if (duplicate) {
          this.logger.warn(
            { action: 'UPDATE', addonId: id, duplicateId: duplicate.id },
            `Addon name '${dto.name}' already exists`
          );

          await this.auditHelper.log({
            entityId: id,
            actionDesc: 'UPDATE',
            sourceService: 'master-service',
            severity: 'WARN',
            metadata: { duplicateId: duplicate.id, attemptedName: dto.name },
            requestId: meta?.requestId,
            correlationId: meta?.correlationId,
            ipAddress: meta?.ipAddress,
            userAgent: meta?.userAgent,
          });

          return ResponseFactory.conflict(
            `Addon name '${dto.name}' already exists. Please choose a different name.`
          );
        }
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
      this.logger.info(
        { action: 'UPDATE_ADDON_SUCCESS', addonId: id },
        'Addon updated successfully'
      );

      await this.auditHelper.log({
        // entityTypeId: await this.entityTypeService.getEntityTypeId('generalAddon'),
        entityId: id,
        actionDesc: 'UPDATE',
        sourceService: 'master-service',
        severity: 'INFO',
        fullBeforeData: existing,
        fullAfterData: updatedAddon,
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
      });
      return updatedAddon;
    } catch (error) {
      this.logger.error(
        { action: 'UPDATE_ADDON_ERROR', addonId: id, error: error.message, stack: error.stack },
        'Error occurred while updating addon'
      );

      await this.auditHelper.log({
        // entityTypeId: await this.entityTypeService.getEntityTypeId('generalAddon'),
        entityId: id,
        actionDesc: 'UPDATE',
        sourceService: 'master-service',
        severity: 'ERROR',
        metadata: { error: error.message, stack: error.stack },
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
      });

      throw error;
    }
  }




  async deleteGeneralAddons(ids: string[] | string, meta?: any) {
    try {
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
        this.logger.warn(
          { action: 'DELETE_ADDON_NOT_FOUND', notFoundIds },
          'Some addon IDs not found or already deleted'
        );

        await this.auditHelper.log({
          // entityTypeId: await this.entityTypeService.getEntityTypeId('generalAddon'),
          entityId: notFoundIds.join(','),
          actionDesc: 'DELETE',
          sourceService: 'master-service',
          severity: 'WARN',
          metadata: { reason: 'Addons not found or already deleted' },
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
        });
        return ResponseFactory.notFound(
          `Addons with IDs ${notFoundIds.join(', ')} not found or already deleted.`
        );
      }

      await this.repo.updateMany(
        'generalProductAddonMap',
        { addonId: { in: foundIds } },
        { isDeleted: true, isActive: false, updatedAt: new Date() }
      );


      await this.repo.updateMany(
        'generalAddon',
        { id: { in: foundIds } },
        { isDeleted: true, isActive: false, updatedAt: new Date() }
      );
      this.logger.info(
        { action: 'DELETE_ADDON_SUCCESS', deletedIds: foundIds },
        `Deleted ${foundIds.length} addons successfully`
      );

      await this.auditHelper.log({
        // entityTypeId: await this.entityTypeService.getEntityTypeId('generalAddon'),
        entityId: foundIds.join(','),
        actionDesc: 'DELETE',
        sourceService: 'master-service',
        severity: 'INFO',
        fullAfterData: { deletedIds: foundIds },
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
      });
      return ResponseFactory.success(
        { deletedAddons: foundIds.length },
        'Addons deleted successfully.'
      );

    } catch (error) {
      this.logger.error(
        { action: 'DELETE_ADDON_ERROR', ids, error: error.message, stack: error.stack },
        'Error occurred while deleting addons'
      );

      await this.auditHelper.log({
        // entityTypeId: await this.entityTypeService.getEntityTypeId('generalAddon'),
        entityId: Array.isArray(ids) ? ids.join(',') : ids,
        actionDesc: 'DELETE',
        sourceService: 'master-service',
        severity: 'ERROR',
        metadata: { error: error.message, stack: error.stack },
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
      });

      throw error;
    }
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
