import { RepositoryService } from '@app/shared/repositories/prisma.respository';
import { Inject, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { ResponseFactory } from '@app/shared';
import { ResponseMessages } from '@app/shared/utils/response-messages';
import { AuditPublisher } from '@app/shared/audit-log/audit-publisher';
import type { Logger } from 'pino';
import { buildQueryOptions } from '@app/shared/utils/query-utils';
import { CreateOrchestrationKeyValueStoreDto, UpdateOrchestrationKeyValueStoreDto } from './dto/key-value-store.dto';
import { OrchestrationKeyValueStore } from './interface/orchestration-key-value-store.interface';
import { OrchestrationCategoryRelation, OrchestrationKeyValueCategory } from '../orchestration-key-value-category/interface/orchestration-key-value-category.interface';

@Injectable()
export class OrchestrationKeyValueStoreService {
  private readonly repo: RepositoryService;
  constructor(private readonly prisma: PrismaService,
    private readonly auditHelper: AuditPublisher,
    @Inject('LOGGER') private readonly logger: Logger,
  ) {
    this.repo = new RepositoryService(prisma);
  }

  async createOrchestrationKeyValueStore(
    payload: { meta?: any } & CreateOrchestrationKeyValueStoreDto
  ) {
    const { meta, ...dto } = payload;

    try {
      const category = await this.repo.findFirst<OrchestrationKeyValueCategory>(
        'orchestKeyValueCategory',
        { id: dto.categoryId, isDeleted: false }
      );

      if (!category) {
        this.logger.warn(
          {
            action: 'CREATE_ORCHESTRATION_KEY_VALUE_STORE_CATEGORY_NOT_FOUND',
            categoryId: dto.categoryId,
          },
          'Category not found for Orchestration KV creation'
        );

        return ResponseFactory.notFound(ResponseMessages.CATEGORY.NOT_FOUND);
      }

      const existingKey = await this.repo.findFirst<OrchestrationKeyValueStore>(
        'orchestKeyValueStore',
        { categoryId: dto.categoryId, keyName: dto.keyName, isDeleted: false }
      );

      if (existingKey) {
        this.logger.warn(
          {
            action: 'CREATE_ORCHESTRATION_KEY_VALUE_STORE_DUPLICATE_KEY',
            keyName: dto.keyName,
            categoryId: dto.categoryId,
          },
          'Duplicate key found in Orchestration Key Value Store'
        );

        return ResponseFactory.conflict(ResponseMessages.KEY_VALUE.ALREADY_EXISTS);
      }
      const parentKeyId = dto.parentKeyId?.trim() || null;
      if (parentKeyId) {
        const parentKey = await this.repo.findFirst<OrchestrationKeyValueStore>(
          'orchestKeyValueStore',
          { id: parentKeyId, isDeleted: false, isActive: true }
        );

        if (!parentKey) {
          this.logger.warn(
            { action: 'CREATE__ORCHESTRATION_KEY_VALUE_STORE_PARENT_NOT_FOUND', parentKeyId },
            'Parent key not found or inactive'
          );
          return ResponseFactory.notFound(`Parent key with ID ${parentKeyId} does not exist or is inactive`);
        }
      }

      const newStore = await this.repo.create<
        OrchestrationKeyValueStore,
        Partial<OrchestrationKeyValueStore>
      >('orchestKeyValueStore', {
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
          action: 'CREATE_ORCHESTRATION_KEY_VALUE_STORE_SUCCESS',
          storeId: newStore.id,
          categoryId: dto.categoryId,
        },
        'Orchestration Key Value Store created successfully'
      );

      await this.auditHelper
        .log({
          entityTypeId: 'orchestKeyValueStore',
          entityId: newStore.id,
          actionDesc: 'CREATE',
          sourceService: 'orchestration-svc',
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
          action: 'CREATE_ORCHESTRATION_KEY_VALUE_STORE_ERROR',
          categoryId: dto.categoryId,
          error: error.message,
          stack: error.stack,
        },
        'Error occurred while creating Orchestration Key Value Store'
      );

      await this.auditHelper
        .log({
          entityTypeId: 'orchestKeyValueStore',
          actionDesc: 'CREATE',
          sourceService: 'orchestration-svc',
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

  async getOrchestrationKeyValueStore(id: string, meta?: any) {
    try {

      const store = await this.repo.findActiveById<OrchestrationKeyValueStore>(
        'orchestKeyValueStore',
        id,
      );

      if (!store) {

        return ResponseFactory.notFound(ResponseMessages.KEY_VALUE.NOT_FOUND)

      }

      const category = await this.repo.findFirst<OrchestrationKeyValueCategory>(
        'orchestKeyValueCategory',
        { id: store.categoryId, isDeleted: false }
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
      this.logger.info(
        { action: 'GET_KEY_VALUE_STORE_SUCCESS', storeId: id },
        'key value store fetched successfully',
      );
      let parent: OrchestrationKeyValueStore | null = null;
      if (store.parentKeyId) {
        parent = await this.repo.findFirst<OrchestrationKeyValueStore>(
          'orchestKeyValueStore',
          { id: store.parentKeyId, isDeleted: false }
        );
        if (!parent) {
          return ResponseFactory.notFound(
            ResponseMessages.KEY_VALUE.NOT_FOUND
          );
        }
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
          entityTypeId: 'orchestKeyValueStore',
          entityId: result.id,
          actionDesc: 'VIEW',
          sourceService: 'orchestration-svc',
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
          entityTypeId: 'orchestKeyValueStore',
          entityId: id,
          actionDesc: 'VIEW',
          sourceService: 'orchestration-svc',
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

  async listOrchestrationKeyValueStore(
    page: number,
    limit: number,
    filters: Record<string, any> = {},
    sortBy: string = 'createdAt',
    sortOrder: 'asc' | 'desc' = 'desc',
    searchTerm?: string,
    dropdown: boolean = false,
    parent?: boolean,
  ) {
    try{
    const parsedPage = page && page > 0 ? Number(page) : 1;
    const parsedLimit = limit && limit > 0 ? Number(limit) : 10;
    const { parentKeyId, categoryId, code, keyName, isActive, isDeleted, createdBy, updatedBy, storeCode } = filters;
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
      const relation = await this.repo.findFirst<OrchestrationCategoryRelation>(
        'orchestCategoryRelation',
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
          entityName: 'orchestKeyValueStore',
          dropdown: true,
        });

        items = await this.repo.findAll('orchestKeyValueStore', {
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
      const paginated = await this.repo.findAllPaginated<OrchestrationKeyValueStore>(
        'orchestKeyValueStore',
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
      ...(code ? { category: { code: { contains: code, mode: 'insensitive' } } } : {}),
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
        entityName: 'orchestKeyValueStore',
        dropdown: true,
      });

      items = await this.repo.findAll('orchestKeyValueStore', {
        where,
        select,
        orderBy: { [sortBy]: sortOrder },
      });
      total = items.length;
    } else {
      const paginated = await this.repo.findAllPaginated<OrchestrationKeyValueStore>('orchestKeyValueStore', {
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
      totalPages: Math.ceil(total / parsedLimit),
      limit: parsedLimit,
    };
  }catch (error) {
    this.logger.error(
      {
        action: "LIST_ORCHESTRATIONKEY_VALUESTORE_ERROR",
        error: error.message,
        stack: error.stack,
        filters,
        page,
        limit,
      },
      "Error occurred while listing orchestration key value store"
    );

    throw error;
  }
}

  async updateOrchestrationKeyValueStore(id: string, dto: UpdateOrchestrationKeyValueStoreDto, meta?: any) {
    try {

      const existing = await this.repo.findFirst<OrchestrationKeyValueStore>('orchestKeyValueStore', {
        id,
        isDeleted: false,
      });

      if (!existing) {
        this.logger.warn(
          { action: 'UPDATE_ORCHESTRATION_KEY_VALUE_STORE_NOT_FOUND', storeId: id },
          'Key value store not found for update'
        );
        return ResponseFactory.notFound(ResponseMessages.KEY_VALUE.NOT_FOUND);
      }

      if (

        (dto.keyName && dto.keyName !== existing.keyName) ||
        (dto.categoryId && dto.categoryId !== existing.categoryId)
      ) {
        const duplicate = await this.repo.findFirst<OrchestrationKeyValueStore>('orchestKeyValueStore', {
          keyName: dto.keyName ?? existing.keyName,
          categoryId: dto.categoryId ?? existing.categoryId,
          isDeleted: false,
        });

        if (duplicate) {
          this.logger.warn(
            {
              action: 'UPDATE_ORCHESTRATION_KEY_VALUE_STORE_DUPLICATE',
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
      const updated = await this.repo.update<OrchestrationKeyValueStore, Partial<OrchestrationKeyValueStore>>(
        'orchestKeyValueStore',
        { id },
        {
          categoryId: dto.categoryId ?? existing.categoryId,
          keyName: dto.keyName ?? existing.keyName,
          code: dto.code ?? existing.code,
          parentKeyId: dto.parentKeyId ?? existing.parentKeyId,
          metadata: parsedMetadata,
          isActive: dto.isActive ?? existing.isActive,
          updatedAt: new Date(),

        }
      );
      this.logger.info(
        { action: 'UPDATE_ORCHESTRATION_KEY_VALUE_STORE_SUCCESS', storeId: updated.id },
        'Key value store updated successfully'
      );
      await this.auditHelper.log({
        entityTypeId: 'orchestKeyValueStore',
        entityId: updated.id,
        actionDesc: 'UPDATE',
        sourceService: 'orchestration-svc',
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
        { action: 'UPDATE_ORCHESTRATION_KEY_VALUE_STORE_ERROR', storeId: id, error: error.message },
        'Error updating key value store'
      );
      await this.auditHelper.log({
        entityTypeId: 'orchestKeyValueStore',
        actionDesc: 'UPDATE',
        sourceService: 'orchestration-svc',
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


  async deleteOrchestrationKeyValueStore(ids: string[] | string, meta?: any) {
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
      const existing = await this.repo.findAll<OrchestrationKeyValueStore>(
        'orchestKeyValueStore',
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
      const children = await this.repo.findAll<OrchestrationKeyValueStore>(
        'orchestKeyValueStore',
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
      await this.repo.updateMany(
        'orchestKeyValueStore',
        { id: { in: existingIds } },
        {
          isDeleted: true,
          updatedAt: new Date(),
          updatedBy: meta?.createdBy,
        },
      );

      this.logger.info(
        { action: 'DELETE_KEY_VALUE_STORE_SUCCESS', ids: existingIds },
        'Key Value Stores deleted successfully'
      );

      await this.auditHelper
        .log({
          entityTypeId: 'orchestKeyValueStore',
          entityId: existingIds.join(','),
          actionDesc: 'DELETE',
          sourceService: 'orchestration-svc',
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
          action: 'DELETE_ORCHESTRATION_KEY_VALUE_STORE_ERROR',
          error: error.message,
          stack: error.stack,
        },
        'Error occurred while deleting Key Value Store'
      );

      await this.auditHelper
        .log({
          entityTypeId: 'orchestKeyValueStore',
          entityId: Array.isArray(ids) ? ids.join(',') : ids,
          actionDesc: 'DELETE',
          sourceService: 'orchestration-svc',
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
