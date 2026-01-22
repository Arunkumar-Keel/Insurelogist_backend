import { RepositoryService } from '@app/shared/repositories/prisma.respository';
import { Inject, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma-service/prisma.service';
import { CreateApiEngineKeyValueStoreDto, UpdateApiEngineKeyValueStoreDto } from './dto/key-value-store.dto';
import { ResponseFactory } from '@app/shared';
import { ResponseMessages } from '@app/shared/utils/response-messages';
import { ApiEngineKeyValueStore } from './interface/api-engine-key-value-store.interface';
import { ApiEngineCategoryRelation, ApiEngineKeyValueCategory } from '../api-engine-key-value-category/interface/api-engine-key-value-category.interface';
import { AuditPublisher } from '@app/shared/audit-log/audit-publisher';
import type { Logger } from 'pino';
import { buildQueryOptions } from '@app/shared/utils/query-utils';

@Injectable()
export class ApiEngineKeyValueStoreService {
  private readonly repo: RepositoryService;
  constructor(private readonly prisma: PrismaService,
    private readonly auditHelper: AuditPublisher,
    @Inject('LOGGER') private readonly logger: Logger,
  ) {
    this.repo = new RepositoryService(prisma);
  }

  async createApiEngineKeyValueStore(
    payload: { meta?: any } & CreateApiEngineKeyValueStoreDto
  ) {
    const { meta, ...dto } = payload;

    try {
      const category = await this.repo.findFirst<ApiEngineKeyValueCategory>(
        'apiEngineKeyValueCategory',
        { id: dto.categoryId, isDeleted: false }
      );

      if (!category) {
        this.logger.warn(
          {
            action: 'CREATE_API_ENGINE_KEY_VALUE_STORE_CATEGORY_NOT_FOUND',
            categoryId: dto.categoryId,
          },
          'Category not found for API Engine KV creation'
        );

        return ResponseFactory.notFound(ResponseMessages.CATEGORY.NOT_FOUND);
      }

      const existingKey = await this.repo.findFirst<ApiEngineKeyValueStore>(
        'apiEngineKeyValueStore',
        { categoryId: dto.categoryId, keyName: dto.keyName, isDeleted: false }
      );

      if (existingKey) {
        this.logger.warn(
          {
            action: 'CREATE_API_ENGINE_KEY_VALUE_STORE_DUPLICATE_KEY',
            keyName: dto.keyName,
            categoryId: dto.categoryId,
          },
          'Duplicate key found in API Engine Key Value Store'
        );

        return ResponseFactory.conflict(ResponseMessages.KEY_VALUE.ALREADY_EXISTS);
      }
      const parentKeyId = dto.parentKeyId?.trim() || null;
      if (parentKeyId) {
        const parentKey = await this.repo.findFirst<ApiEngineKeyValueStore>(
          'apiEngineKeyValueStore',
          { id: parentKeyId, isDeleted: false, isActive: true }
        );

        if (!parentKey) {
          this.logger.warn(
            { action: 'CREATE_API_ENGINE_KEY_VALUE_STORE_PARENT_NOT_FOUND', parentKeyId },
            'Parent key not found or inactive'
          );
          return ResponseFactory.notFound(`Parent key with ID ${parentKeyId} does not exist or is inactive`);
        }
      }

      const newStore = await this.repo.create<
        ApiEngineKeyValueStore,
        Partial<ApiEngineKeyValueStore>
      >('apiEngineKeyValueStore', {
        categoryId: dto.categoryId,
        code: dto.code,
        keyName: dto.keyName,
        parentKeyId: parentKeyId,
        metadata: dto.metadata,
        isActive: dto.isActive ?? true,
        createdBy: meta?.createdBy,
      });

      this.logger.info(
        {
          action: 'CREATE_API_ENGINE_KEY_VALUE_STORE_SUCCESS',
          storeId: newStore.id,
          categoryId: dto.categoryId,
        },
        'API Engine Key Value Store created successfully'
      );

      await this.auditHelper
        .log({
          entityTypeId: 'apiEngineKeyValueStore',
          entityId: newStore.id,
          actionDesc: 'CREATE',
          sourceService: 'api-engine-svc',
          severity: 'INFO',
          deltaData: newStore,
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

      return newStore;
    } catch (error) {
      this.logger.error(
        {
          action: 'CREATE_API_ENGINE_KEY_VALUE_STORE_ERROR',
          categoryId: dto.categoryId,
          error: error.message,
          stack: error.stack,
        },
        'Error occurred while creating Api Engine Key Value Store'
      );

      await this.auditHelper
        .log({
          entityTypeId: 'apiEngineKeyValueStore',
          actionDesc: 'CREATE',
          sourceService: 'api-engine-svc',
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
          this.logger.error({
            action: 'AUDIT_LOG_FAILED',
            error: err.message,
          })
        );

      throw error;
    }
  }


  async getApiEngineKeyValueStore(id: string, meta?: any) {
    try {

      const store = await this.repo.findActiveById<ApiEngineKeyValueStore>(
        'apiEngineKeyValueStore',
        id,
      );

      if (!store) {

        ResponseFactory.notFound(ResponseMessages.KEY_VALUE.NOT_FOUND)

      }

      const category = await this.repo.findActiveById<ApiEngineKeyValueCategory>(
        'apiEngineKeyValueCategory',
        store.categoryId,
      );
      this.logger.info(
        { action: 'GET_KEY_VALUE_STORE_SUCCESS', storeId: id },
        'key value store fetched successfully',
      );
      if (!category) {
        this.logger.warn({
          action: 'KEY_VALUE_CATEGORY_NOT_FOUND',
          storeId: id,
          categoryId: store.categoryId,
        });
        return ResponseFactory.notFound(
          ResponseMessages.CATEGORY.NOT_FOUND,
        );
      }
      let parent: ApiEngineKeyValueStore | null = null;
      if (store.parentKeyId) {
        parent = await this.repo.findFirst<ApiEngineKeyValueStore>(
          'apiEngineKeyValueStore',
          { id: store.parentKeyId, isDeleted: false }
        );
      }
      const result = {
        id: store.id,
        categoryId: store.categoryId,
        code: store.code,
        metadata: store.metadata,
        keyName: store.keyName,
        parentKeyId: store.parentKeyId,
        isActive: store.isActive,
        createdAt: store.createdAt?.toISOString() ?? '',
        updatedAt: store.updatedAt?.toISOString() ?? '',
        category: category
          ? {
            id: category.id,
            categoryName: category.categoryName,
            description: category.description ?? '',
          }
          : null,
        parent: parent
          ? {
            id: parent.id,
            keyName: parent.keyName,
            isActive: parent.isActive,
          }
          : null,
        keyValues: [],
      };
      if (meta?.authorization) {
        await this.auditHelper.log({
          entityTypeId: 'apiEngineKeyValueStore',
          entityId: result.id,
          actionDesc: 'VIEW',
          sourceService: 'api-engine-svc',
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
      } return result
    } catch (error) {
      this.logger.error(
        { action: 'GET_KEY_VALUE_STORE_ERROR', storeId: id, error: error.message },
        'Failed to fetch key value store',
      );
      if (meta?.authorization) {
        await this.auditHelper.log({
          entityTypeId: 'apiEngineKeyValueStore',
          actionDesc: 'VIEW',
          sourceService: 'api-engine-svc',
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
      } throw error;
    }
  }

  async getApiEngineKeyValueStoreKeyName(keyName: string) {
    try {
      const stores = await this.repo.findAll<ApiEngineKeyValueStore>(
        'apiEngineKeyValueStore',
        { where: { keyName, isDeleted: false } }
      );
      if (!stores.length) {
        return ResponseFactory.notFound(ResponseMessages.KEY_VALUE.NOT_FOUND);
      }

      return stores;
    } catch (error) {
      throw error;
    }
  }


  async listApiEngineKeyValueStore(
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
      const { parentKeyId, categoryId, code, storeCode, keyName, isActive, isDeleted, createdBy, updatedBy } = filters;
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
        const relation = await this.repo.findFirst<ApiEngineCategoryRelation>(
          'apiEngineCategoryRelation',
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
          category: {
            isDeleted: false,
          },
        };
        //  Dropdown mode
        if (dropdown) {
          const { select } = buildQueryOptions({
            entityName: 'apiEngineKeyValueStore',
            dropdown: true,
          });

          items = await this.repo.findAll('apiEngineKeyValueStore', {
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
        const paginated = await this.repo.findAllPaginated<ApiEngineKeyValueStore>(
          'apiEngineKeyValueStore',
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

      // Normal key-value fetch
      const where: any = {
        ...(isActive === undefined ? {} : { isActive }),
        ...(isDeleted == undefined ? {} : { isDeleted }),
        ...(categoryId ? { categoryId } : {}),
        ...(code ? { category: { code } } : {}),
        ...(storeCode ? { code: storeCode } : {}),
        ...(parentKeyId ? { parentKeyId } : {}),
        ...(keyName ? { keyName } : {}),
        ...(createdBy ? { createdBy } : {}),
        ...(updatedBy ? { updatedBy } : {}),
        category: {
          isDeleted: false,
          ...(code ? { code } : {}),
        },
      };

      if (searchTerm) {
        where.OR = [
          { keyName: { contains: searchTerm, mode: 'insensitive' } },
          { category: { categoryName: { contains: searchTerm, mode: 'insensitive' } } },
        ];
      }

      if (dropdown) {
        const { select } = buildQueryOptions({
          entityName: 'apiEngineKeyValueStore',
          dropdown: true,
        });

        items = await this.repo.findAll('apiEngineKeyValueStore', {
          where,
          select,
          orderBy: { [sortBy]: sortOrder },
        });
        total = items.length;
      } else {
        const paginated = await this.repo.findAllPaginated<ApiEngineKeyValueStore>('apiEngineKeyValueStore', {
          where,
          skip: (parsedPage - 1) * parsedLimit,
          take: parsedLimit,
          orderBy: { [sortBy]: sortOrder },
          include: {
            category: { select: { id: true, categoryName: true, code: true } },
            parent: { select: { id: true, keyName: true } },
          },
        });

        items = paginated.data;
        total = paginated.total;
      }

      const responseItems = items.map((store) => ({
        id: store.id,
        categoryId: store.categoryId,
        keyName: store.keyName,
        code: store.code,
        metadata: store.metadata,
        parentKeyId: store.parentKeyId,
        isActive: store.isActive,
        createdBy: store.createdBy,
        updatedBy: store.updatedBy,
        createdAt: store.createdAt,
        updatedAt: store.updatedAt,
        category: store.category
          ? {
            id: store.category.id, categoryName: store.category.categoryName, code: store.category.code,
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
        totalPages: Math.ceil(total / limit),
        limit: parsedLimit,
      };
    } catch (error) {
      this.logger.error(
        {
          action: "LIST_API_ENGINE_KEY_VALUE_STORE_ERROR",
          error: error.message,
          stack: error.stack,
          filters,
          page,
          limit,
        },
        "Error occurred while listing api engine key value store"
      );

      throw error;
    }
  }


  async updateApiEngineKeyValueStore(id: string, dto: UpdateApiEngineKeyValueStoreDto, meta?: any) {
    try {

      const existing = await this.repo.findFirst<ApiEngineKeyValueStore>('apiEngineKeyValueStore', {
        id,
        isDeleted: false,
      });

      if (!existing) {
        this.logger.warn(
          { action: 'UPDATE_API_ENGINE_KEY_VALUE_STORE_NOT_FOUND', storeId: id },
          'Key value store not found for update'
        );
        return ResponseFactory.notFound(ResponseMessages.KEY_VALUE.NOT_FOUND);
      }

      if (

        (dto.keyName && dto.keyName !== existing.keyName) ||
        (dto.categoryId && dto.categoryId !== existing.categoryId)
      ) {
        const duplicate = await this.repo.findFirst<ApiEngineKeyValueStore>('apiEngineKeyValueStore', {
          keyName: dto.keyName ?? existing.keyName,
          categoryId: dto.categoryId ?? existing.categoryId,
          isDeleted: false,
        });

        if (duplicate) {
          this.logger.warn(
            {
              action: 'UPDATE_API_ENGINE_KEY_VALUE_STORE_DUPLICATE',
              keyName: dto.keyName,
              categoryId: dto.categoryId,
            },
            'Duplicate key name found while updating key value store'
          );
          return ResponseFactory.conflict(ResponseMessages.KEY_VALUE.ALREADY_EXISTS);
        }
      }
      const parsedMetadata =
        typeof dto.metadata === 'string'
          ? JSON.parse(dto.metadata)
          : dto.metadata ?? existing.metadata;
      const updated = await this.repo.update<ApiEngineKeyValueStore, Partial<ApiEngineKeyValueStore>>(
        'apiEngineKeyValueStore',
        { id },
        {
          categoryId: dto.categoryId ?? existing.categoryId,
          code: dto.code ?? existing.code,
          keyName: dto.keyName ?? existing.keyName,
          parentKeyId: dto.parentKeyId ?? existing.parentKeyId,
          metadata: parsedMetadata,
          isActive: dto.isActive ?? existing.isActive,
          updatedAt: new Date(),

        }
      );
      this.logger.info(
        { action: 'UPDATE_API_ENGINE_KEY_VALUE_STORE_SUCCESS', storeId: updated.id },
        'Key value store updated successfully'
      );
      await this.auditHelper.log({
        entityTypeId: 'apiEngineKeyValueStore',
        entityId: updated.id,
        actionDesc: 'UPDATE',
        sourceService: 'api-engine-svc',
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
      return updated;
    } catch (error) {
      this.logger.error(
        { action: 'UPDATE_API_ENGINE_KEY_VALUE_STORE_ERROR', storeId: id, error: error.message },
        'Error updating key value store'
      );
      await this.auditHelper.log({
        entityTypeId: 'apiEngineKeyValueStore',
        actionDesc: 'UPDATE',
        sourceService: 'api-engine-svc',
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


  async deleteApiEngineKeyValueStore(ids: string[] | string, meta?: any) {
    try {
      const idArray = Array.isArray(ids)
        ? ids.filter(Boolean)
        : ids.split(',').map((id) => id.trim()).filter(Boolean);

      if (idArray.length === 0) {
        return ResponseFactory.badRequest("No valid IDs provided");
      }

      // -------------------------------
      // 1. Fetch existing key-value items
      // -------------------------------
      const existing = await this.repo.findAll<ApiEngineKeyValueStore>(
        'apiEngineKeyValueStore',
        {
          where: { id: { in: idArray }, isDeleted: false },
        }
      );

      const existingIds = existing.map((e) => e.id);

      // IDs not found
      const notFoundIds = idArray.filter((id) => !existingIds.includes(id));
      if (notFoundIds.length > 0) {
        return ResponseFactory.notFound(
          `Key Value Store with IDs ${notFoundIds.join(', ')} not found or already deleted`
        );
      }

      // -------------------------------
      // 2. Check if any ID is used as a parent
      // -------------------------------
      const children = await this.repo.findAll<ApiEngineKeyValueStore>(
        'apiEngineKeyValueStore',
        {
          where: {
            parentKeyId: { in: existingIds },
            isDeleted: false,
          },
        }
      );

      if (children.length > 0) {
        const parentBlockedIds = [...new Set(children.map((c) => c.parentKeyId))];
        return ResponseFactory.conflict(
          `Cannot delete Key Value Store(s) because they are parent of other keys: ${parentBlockedIds.join(', ')}`
        );
      }

      // -------------------------------
      // 3. Soft delete all records in SINGLE QUERY (NO LOOP)
      // -------------------------------
      await this.prisma.apiEngineKeyValueStore.updateMany({
        where: { id: { in: existingIds } },
        data: { isDeleted: true, updatedAt: new Date() },
      });

      this.logger.info(
        { action: 'DELETE_KEY_VALUE_STORE_SUCCESS', ids: existingIds },
        'Key Value Stores deleted successfully'
      );

      await this.auditHelper
        .log({
          entityTypeId: 'apiEngineKeyValueStore',
          entityId: existingIds.join(','),
          actionDesc: 'DELETE',
          sourceService: 'api-engine-svc',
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
          this.logger.error({ action: 'AUDIT_LOG_FAILED', error: err.message })
        );

      return ResponseFactory.success(existingIds, 'Key Value Store(s) deleted successfully');
    } catch (error) {
      this.logger.error(
        {
          action: 'DELETE_API_ENGINE_KEY_VALUE_STORE_ERROR',
          error: error.message,
          stack: error.stack,
        },
        'Error occurred while deleting Key Value Store'
      );

      await this.auditHelper
        .log({
          entityTypeId: 'apiEngineKeyValueStore',
          actionDesc: 'DELETE',
          sourceService: 'api-engine-svc',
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


}
