import { Inject, Injectable } from '@nestjs/common';
import { CreateGeneralKeyValueStoreDto, UpdateGeneralKeyValueStoreDto } from './dto/general-key-value-store.dto';
import { PrismaService } from '../../prisma/prisma.service';
import { RepositoryService } from '@app/shared/repositories/prisma.respository';
import { GeneralCategoryRelation, GeneralKeyValueCategory } from '../general-key-value-category/interface/general-key-value-category.interface';
import { ResponseFactory } from '@app/shared';
import { GeneralKeyValueStore } from './interface/general-key-value-store.interface';
import { ResponseMessages } from '@app/shared/utils/response-messages';
import { buildQueryOptions } from '@app/shared/utils/query-utils';
import { AuditPublisher } from '@app/shared/audit-log/audit-publisher';
import type { Logger } from 'pino';

@Injectable()
export class GeneralKeyValueStoreService {
  constructor(private readonly prisma: PrismaService,
    private readonly repo: RepositoryService,
    private readonly auditHelper: AuditPublisher,
    @Inject('LOGGER') private readonly logger: Logger,
  ) { }

  private keyvaluestoreToResponse(item: any): any {
    return {
      id: item?.id,
      categoryId: item?.categoryId,
      keyName: item?.keyName,
      parentKeyId: item?.parentKeyId,
      sortOrder: item?.sortOrder,
      categoryName: item?.categoryName,
      code: item?.code,
      isActive: item?.isActive,
      parentCategoryId: item?.parentCategoryId,
      category: item?.category ? {
        id: item?.category?.id,
        categoryName: item?.category?.categoryName,
        code: item?.category?.code
      } : null,
      parent: item?.parent ? {
        id: item?.parent?.id,
        keyName: item?.parent?.keyName,
        isActive: item?.parent?.isActive

      } : null,
      createdBy: item?.createdBy,
      updatedBy: item?.updatedBy,
      createdAt: item?.createdAt,
      updatedAt: item?.updatedAt
    };
  }

  async createGeneralKeyValueStore(payload: { meta?: any } & CreateGeneralKeyValueStoreDto) {
    const { meta, ...dto } = payload;
    try {
      const category = await this.repo.findFirst<GeneralKeyValueCategory>(
        'generalKeyValueCategory',
        { id: dto.categoryId, isDeleted: false }
      );
      if (!category) {
        this.logger.warn({
          action: 'CREATE_GENERAL_KEY_VALUE_STORE_CATEGORY_NOT_FOUND',
          categoryId: dto.categoryId,
        }, 'Category not found for key value creation');

        return ResponseFactory.notFound(ResponseMessages.CATEGORY.NOT_FOUND);
      }
      const existingKey = await this.repo.findFirst<GeneralKeyValueStore>(
        'generalKeyValueStore',
        { categoryId: dto.categoryId, keyName: dto.keyName, isDeleted: false }
      );
      if (dto.parentKeyId) {
        const parent = await this.repo.findFirst<GeneralKeyValueStore>(
          'generalKeyValueStore',
          { id: dto.parentKeyId, isDeleted: false }
        );
        if (!parent) {
          return ResponseFactory.notFound(`Parent key with ID ${dto.parentKeyId} not found`);
        }
        if (existingKey) {
          this.logger.warn({
            action: 'CREATE_GENERAL_KEY_VALUE_STORE_DUPLICATE_KEY',
            keyName: dto.keyName,
            categoryId: dto.categoryId,
          }, 'Duplicate key name found in key value store');
          return ResponseFactory.conflict(ResponseMessages.KEY_VALUE.ALREADY_EXISTS);
        }

        // Validate parent key if provided
        if (dto.parentKeyId) {
          this.logger.warn({
            action: 'CREATE_GENERAL_KEY_VALUE_STORE_PARENT_NOT_FOUND',
            parentKeyId: dto.parentKeyId,
          }, 'Parent key not found or inactive');

          const parentKey = await this.repo.findFirst<GeneralKeyValueStore>(
            'generalKeyValueStore',
            { id: dto.parentKeyId, isDeleted: false, isActive: true }
          );
          if (!parentKey) {
            return ResponseFactory.notFound(
              `Parent key with ID ${dto.parentKeyId} does not exist or is inactive`
            );
          }
        }
      }
      const newStore = await this.repo.create<GeneralKeyValueStore, Partial<GeneralKeyValueStore>>(
        'generalKeyValueStore',
        {
          categoryId: dto.categoryId,
          keyName: dto.keyName,
          parentKeyId: dto.parentKeyId ?? null,
          sortOrder: dto.sortOrder ?? 0,
          isActive: dto.isActive ?? true,
          createdBy: meta?.createdBy,
        }
      );
      this.logger.info({
        action: 'CREATE_GENERAL_KEY_VALUE_STORE_SUCCESS',
        storeId: newStore.id,
        categoryId: dto.categoryId,
      }, 'General key value store created successfully');
      await this.auditHelper.log({
        entityTypeId: 'generalKeyValueStore',
        entityId: newStore.id,
        actionDesc: 'CREATE',
        sourceService: 'master-management-svc',
        severity: 'INFO',
        deltaData: newStore,
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
        performedByName: meta?.username,
        performedBy: meta?.createdBy,
        eventCategory: 'DOMAIN',
      }).catch(err => this.logger.error({ action: 'AUDIT_LOG_FAILED', error: err.message }));
      return this.keyvaluestoreToResponse(newStore);
    } catch (error) {
      this.logger.error({
        action: 'CREATE_GENERAL_KEY_VALUE_STORE_ERROR',
        categoryId: dto.categoryId,
        error: error.message,
        stack: error.stack,
      }, 'Error occurred while creating general key value store');
      await this.auditHelper.log({
        entityTypeId: 'generalKeyValueStore',
        actionDesc: 'CREATE',
        sourceService: 'master-management-svc',
        severity: 'ERROR',
        metadata: { error: error.message, stack: error.stack },
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
        performedByName: meta?.username,
        performedBy: meta?.createdBy,
        eventCategory: 'DOMAIN',
      }).catch(err => this.logger.error({ action: 'AUDIT_LOG_FAILED', error: err.message }));

      throw error;
    }
  }

  async getGeneralKeyValueStore(id: string, meta?: any) {
    try {
      const store = await this.repo.findActiveById<GeneralKeyValueStore>(
        'generalKeyValueStore',
        id,
        undefined,
        {
          category: { select: { id: true, categoryName: true, description: true, code: true } },
          parent: { select: { id: true, keyName: true, sortOrder: true, isActive: true } },
        }
      );


      if (!store) {
        this.logger.warn(
          { action: 'GET_GENERAL_KEY_VALUE_STORE', storeId: id },
          `Key value store with ID ${id} not found`,
        );
        return ResponseFactory.notFound(ResponseMessages.KEY_VALUE.NOT_FOUND)

      }

      const result = this.keyvaluestoreToResponse(store);

      if (meta?.authorization) {
        await this.auditHelper.log({
          entityTypeId: 'generalKeyValueStore',
          entityId: result.id,
          actionDesc: 'VIEW',
          sourceService: 'master-management-svc',
          severity: 'INFO',
          deltaData: result,
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: 'DOMAIN',
        }).catch(err => this.logger.error({ action: 'AUDIT_LOG_FAILED', error: err.message }));
      }

      return result;
    } catch (error) {
      this.logger.error(
        { action: 'GET_GENERAL_KEY_VALUE_STORE_ERROR', storeId: id, error: error.message },
        'Failed to fetch key value store',
      );

      if (meta?.authorization) {
        await this.auditHelper.log({
          entityTypeId: 'generalKeyValueStore',
          actionDesc: 'VIEW',
          sourceService: 'master-management-svc',
          severity: 'ERROR',
          metadata: { error: error.message, stack: error.stack },
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: 'DOMAIN',
        }).catch(err => this.logger.error({ action: 'AUDIT_LOG_FAILED', error: err.message }));
      }

      throw error;
    }
  }

  async getGeneralKeyValueStoreCategory(categoryId: string, meta?: any) {
    try {
      const allCategoryStores = await this.repo.findAll<GeneralKeyValueStore>(
        'generalKeyValueStore',
        {
          where: { categoryId, isActive: true, isDeleted: false },
          include: {
            category: { select: { id: true, categoryName: true, code: true } },
            parent: { select: { id: true, keyName: true } },
          },
          orderBy: { sortOrder: 'asc' },
        }
      );

      const items = allCategoryStores.map((item) =>
        this.keyvaluestoreToResponse(item)
      );

      return {
        items,
        total: items.length,
        page: 1,
        limit: items.length,
      };

    } catch (error) {
      this.logger.error(
        {
          action: 'GET_STORE_WITH_CATEGORY_MATCHES_ERROR',
          categoryId,
          error: error.message,
        },
        'Failed to fetch store with category matches'
      );
      throw error;
    }
  }


  async listGeneralKeyValueStoreAll(

    page: number,
    limit: number,
    filters: Record<string, any> = {},
    sortBy: string = 'createdAt',
    sortOrder: 'asc' | 'desc' = 'desc',
    searchTerm?: string,
    dropdown: boolean = false,
    parent?: boolean,
  ) {
    try {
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


      if (parent) {
        if (!categoryId) {
          return {
            items: [],
            total: 0,
            currentPage: parsedPage,
            totalPages: 0,
            limit: parsedLimit,
          };
        }

        //  Find parent category for given categoryId
        const relation = await this.repo.findFirst<GeneralCategoryRelation>(
          'generalCategoryRelation',
          {
            childCategoryId: categoryId, isActive: true,
            // select: { parentCategoryId: true },
          },
        );

        if (!relation?.parentCategoryId) {
          return {
            items: [],
            total: 0,
            currentPage: parsedPage,
            totalPages: 0,
            limit: parsedLimit,
          };
        }

        const parentCategoryId = relation.parentCategoryId;

        //  Fetch key-value stores for parent category
        const where: any = {
          categoryId: parentCategoryId,
          isActive: true,
          isDeleted: false,
        };

        //  Dropdown mode
        if (dropdown) {
          const { select } = buildQueryOptions({
            entityName: 'generalKeyValueStore',
            dropdown: true,
          });

          items = await this.repo.findAll('generalKeyValueStore', {
            where,
            select,
            orderBy: { [sortBy]: sortOrder },
          });

          total = items.length;

          return {
            items,
            total,
            currentPage: parsedPage,
            totalPages: Math.ceil(total / parsedLimit),
            limit: parsedLimit,
          };
        }

        //  Paginated mode
        const paginated = await this.repo.findAllPaginated<GeneralKeyValueStore>(
          'generalKeyValueStore',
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

        const responseItems = paginated.data.map((store: any) => ({
          id: store.id,
          keyName: store.keyName,
          categoryId: store.categoryId,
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
          total: paginated.total,
          currentPage: parsedPage,
          totalPages: Math.ceil(paginated.total / parsedLimit),
          limit: parsedLimit,
        };
      }

      //  Normal (non-parent) KeyValueStore listing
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

      // Search condition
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

      //  Dropdown mode for normal flow
      if (dropdown) {
        const { select } = buildQueryOptions({
          entityName: 'generalKeyValueStore',
          dropdown: true,
        });

        items = await this.repo.findAll('generalKeyValueStore', {
          where,
          select,
          orderBy: { [sortBy]: sortOrder },
        });
        total = items.length;
      } else {
        //  Paginated normal mode
        const paginated = await this.repo.findAllPaginated<GeneralKeyValueStore>(
          'generalKeyValueStore',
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
      //  Final unified response mapping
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
    } catch (error) {
      this.logger.error(
        {
          action: "LIST_GENERAL_KEY_VALUE_STORE_ERROR",
          error: error.message,
          stack: error.stack,
          filters,
          page,
          limit,
        },
        "Error occurred while listing general key value store"
      );

      throw error;
    }
  }

  async updateGeneralKeyValueStore(id: string, dto: UpdateGeneralKeyValueStoreDto, meta?: any) {
    try {
      const existing = await this.repo.findFirst<GeneralKeyValueStore>('generalKeyValueStore', {
        id,
        isDeleted: false,
      });

      if (!existing) {
        this.logger.warn(
          { action: 'UPDATE_GENERAL_KEY_VALUE_STORE_NOT_FOUND', storeId: id },
          'Key value store not found for update'
        );
        return ResponseFactory.notFound(ResponseMessages.KEY_VALUE.NOT_FOUND);
      }

      if (
        (dto.keyName && dto.keyName !== existing.keyName) ||
        (dto.categoryId && dto.categoryId !== existing.categoryId)
      ) {
        const duplicate = await this.repo.findFirst<GeneralKeyValueStore>('generalKeyValueStore', {
          keyName: dto.keyName ?? existing.keyName,
          categoryId: dto.categoryId ?? existing.categoryId,
          isDeleted: false,
        });

        if (duplicate) {
          this.logger.warn(
            {
              action: 'UPDATE_GENERAL_KEY_VALUE_STORE_DUPLICATE',
              keyName: dto.keyName,
              categoryId: dto.categoryId,
            },
            'Duplicate key name found while updating key value store'
          );

          return ResponseFactory.conflict(ResponseMessages.KEY_VALUE.ALREADY_EXISTS);
        }
      }
      if (dto.parentKeyId) {
        const parentKey = await this.repo.findFirst<GeneralKeyValueStore>(
          'generalKeyValueStore',
          { id: dto.parentKeyId, isDeleted: false, isActive: true }
        );

        if (!parentKey) {
          this.logger.warn(
            { action: 'UPDATE_GENERAL_KEY_VALUE_STORE_PARENT_NOT_FOUND', parentKeyId: dto.parentKeyId },
            'Parent key not found or inactive during update'
          );
        }
        return ResponseFactory.notFound(
          `Parent key with ID ${dto.parentKeyId} does not exist or is inactive`
        );
      }
      if (dto.categoryId) {
        const category = await this.repo.findFirst('generalKeyValueCategory', {
          id: dto.categoryId,
          isDeleted: false,
          isActive: true,
        });

        if (!category) {
          this.logger.warn(
            { action: 'UPDATE_GENERAL_KEY_VALUE_STORE_CATEGORY_NOT_FOUND', categoryId: dto.categoryId },
            'Category not found or inactive during update'
          );
          return ResponseFactory.notFound(`Category with ID ${dto.categoryId} does not exist or is inactive`);
        }
      }
      const updated = await this.repo.update<GeneralKeyValueStore, Partial<GeneralKeyValueStore>>(
        'generalKeyValueStore',
        { id },
        {
          categoryId: dto.categoryId ?? existing.categoryId,
          keyName: dto.keyName ?? existing.keyName,
          parentKeyId: dto.parentKeyId ?? existing.parentKeyId,
          sortOrder: dto.sortOrder ?? existing.sortOrder,
          isActive: dto.isActive ?? existing.isActive,
          updatedAt: new Date(),
          updatedBy: meta?.createdBy
        }
      );
      this.logger.info(
        { action: 'UPDATE_GENERAL_KEY_VALUE_STORE_SUCCESS', storeId: updated.id },
        'Key value store updated successfully'
      );
      await this.auditHelper.log({
        entityTypeId: 'generalKeyValueStore',
        entityId: updated.id,
        actionDesc: 'UPDATE',
        sourceService: 'master-management-svc',
        severity: 'INFO',
        fullBeforeData: existing,
        fullAfterData: updated,
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
        performedByName: meta?.username,
        performedBy: meta?.createdBy,
        eventCategory: 'DOMAIN',
      }).catch(err => this.logger.error({ action: 'AUDIT_LOG_FAILED', error: err.message }));

      return this.keyvaluestoreToResponse(updated);
    } catch (error) {
      this.logger.error(
        { action: 'UPDATE_GENERAL_KEY_VALUE_STORE_ERROR', storeId: id, error: error.message },
        'Error updating key value store'
      );
      await this.auditHelper.log({
        entityTypeId: 'generalKeyValueStore',
        entityId: id,
        actionDesc: 'UPDATE',
        sourceService: 'master-management-svc',
        severity: 'ERROR',
        metadata: { error: error.message, stack: error.stack },
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
        performedByName: meta?.username,
        performedBy: meta?.createdBy,
        eventCategory: 'DOMAIN',
      }).catch(err => this.logger.error({ action: 'AUDIT_LOG_FAILED', error: err.message }));

      throw error;
    }
  }

  async deleteGeneralKeyValueStore(ids: string[] | string, meta?: any) {
    try {
      const idArray = Array.isArray(ids)
        ? ids.filter(Boolean)
        : ids.split(',').map((id) => id.trim()).filter(Boolean);

      if (idArray.length === 0) {
        return ResponseFactory.badRequest("No valid IDs provided");
      }


      const existing = await this.repo.findAll<GeneralKeyValueStore>(
        'generalKeyValueStore',
        {
          where: { id: { in: idArray }, isDeleted: false },
        }
      );

      const existingIds = existing.map((e) => e.id);

      // Not-found IDs
      const notFoundIds = idArray.filter((id) => !existingIds.includes(id));
      if (notFoundIds.length > 0) {
        return ResponseFactory.notFound(
          `General Key Value Store with IDs ${notFoundIds.join(', ')} not found or already deleted`
        );
      }


      const children = await this.repo.findAll<GeneralKeyValueStore>(
        'generalKeyValueStore',
        {
          where: {
            parentKeyId: { in: existingIds },
            isDeleted: false,
          },
        }
      );

      if (children.length > 0) {
        const blockedParents = [...new Set(children.map((c) => c.parentKeyId))];
        return ResponseFactory.conflict(
          `Cannot delete General Key Value Store(s) because they are parent of other keys: ${blockedParents.join(', ')}`
        );
      }


      await this.prisma.generalKeyValueStore.updateMany({
        where: { id: { in: existingIds } },
        data: {
          isDeleted: true,
          deletedAt: new Date(),
          deletedBy: meta?.createdBy,
        },
      });

      this.logger.info(
        { action: 'DELETE_GENERAL_KEY_VALUE_STORE_SUCCESS', ids: existingIds },
        'General Key Value Store(s) deleted successfully'
      );


      await this.auditHelper
        .log({
          entityTypeId: 'generalKeyValueStore',
          entityId: existingIds.join(','),
          actionDesc: 'DELETE',
          sourceService: 'master-management-svc',
          severity: 'INFO',
          deltaData: { deletedIds: existingIds },
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: 'DOMAIN',
        })
        .catch((err) =>
          this.logger.error({
            action: 'AUDIT_LOG_FAILED',
            error: err.message,
          })
        );

      return ResponseFactory.success(
        existingIds,
        'General Key Value Store(s) deleted successfully'
      );
    } catch (error) {
      this.logger.error(
        {
          action: 'DELETE_GENERAL_KEY_VALUE_STORE_ERROR',
          error: error.message,
          stack: error.stack,
        },
        'Error occurred while deleting General Key Value Store'
      );

      await this.auditHelper
        .log({
          entityTypeId: 'generalKeyValueStore',
          entityId: Array.isArray(ids) ? ids.join(',') : ids,
          actionDesc: 'DELETE',
          sourceService: 'master-management-svc',
          severity: 'ERROR',
          metadata: { error: error.message, stack: error.stack },
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: 'DOMAIN',
        })
        .catch((err) =>
          this.logger.error({ action: 'AUDIT_LOG_FAILED', error: err.message })
        );

      throw error;
    }
  }



  //   async GeneralkeyValueStoreSearch(dto: SearchGeneralKeyValueStoreDto) {
  //     const { page = 1, limit = 10, search } = dto;
  //     const skip = (page - 1) * limit;
  //     const where: any = { deleted: false };

  //     if (search && search.trim() !== '') {
  //       const term = search.trim();
  //       where.OR = [
  //         { keyName: { contains: term, mode: 'insensitive' } },
  //         { iplId: { contains: term, mode: 'insensitive' } },
  //         { categoryId: { contains: term, mode: 'insensitive' } },
  //       ];
  //     }

  //     const [items, total] = await this.prisma.$transaction([
  //       this.prisma.generalKeyValueStore.findMany({
  //         skip,
  //         take: limit,
  //         where,
  //         orderBy: { createdAt: 'desc' },
  //         include: { category: true }, 
  //       }),
  //       this.prisma.generalKeyValueStore.count({ where }),
  //     ]);

  //     // Format response
  //     const responseItems = items.map((store) => ({
  //       id: store.id,
  //       categoryId: store.categoryId,
  //       keyName: store.keyName,
  //       iplId: store.iplId,
  //       parentKeyId: store.parentKeyId,
  //       sortOrder: store.sortOrder,
  //       active: store.active,
  //       category: store.category
  //         ? { id: store.category.id, categoryName: store.category.categoryName }
  //         : null,
  //     }));

  //     return { 
  //       items: responseItems, 
  //       total, 
  //       page, 
  //       limit,
  //       totalPages: Math.ceil(total / limit)
  //     };
  //   }

}