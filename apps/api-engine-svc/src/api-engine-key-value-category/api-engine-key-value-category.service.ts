import { RepositoryService } from '@app/shared/repositories/prisma.respository';
import { Inject, Injectable } from '@nestjs/common';
import { CreateApiEngineKeyValueCategoryDto, UpdateApiEngineKeyValueCategoryDto } from './dto/api-engine-key-value-category.dto';
import { ResponseFactory } from '@app/shared';
import { ResponseMessages } from '@app/shared/utils/response-messages';
import { ApiEngineCategoryRelation, ApiEngineKeyValueCategory } from './interface/api-engine-key-value-category.interface';
import { buildQueryOptions } from '@app/shared/utils/query-utils';
import { AuditPublisher } from '@app/shared/audit-log/audit-publisher';
import type { Logger } from 'pino';
@Injectable()
export class ApiEngineKeyValueCategoryService {

  constructor(
    private readonly auditHelper: AuditPublisher,
    private readonly repo: RepositoryService,
    @Inject('LOGGER') private readonly logger: Logger,
  ) { }
  private keyvaluecategoryToResponse(item: any): any {
    return {
      id: item?.id,
      categoryName: item?.categoryName,
      code: item?.code,
      description: item?.description,
      isActive: item?.isActive,
      parentCategoryId: item?.parentCategoryId,
      parent: item?.parent ? {
        id: item?.parent?.id,
        categoryName: item?.parent?.categoryName,
        description: item?.parent?.description,
        isActive: item?.parent?.isActive

      } : null,
      createdBy: item?.createdBy,
      updatedBy: item?.updateBy,
      createdAt: item?.createdAt,
      updatedAt: item?.updatedAt
    };
  }
  async createApiEngineKeyValueCategory(payload: { meta?: any } & CreateApiEngineKeyValueCategoryDto) {
    const { meta, ...dto } = payload;
    try {
      const existingCategory = await this.repo.findFirst<ApiEngineKeyValueCategory>(
        'apiEngineKeyValueCategory',
        { categoryName: dto.categoryName, isDeleted: false }
      );

      if (existingCategory) {
        this.logger.warn(
          {
            action: 'CREATE_CATEGORY_DUPLICATE',
            categoryName: dto.categoryName,
          },
          `Category "${dto.categoryName}" already exists`,
        );
        return ResponseFactory.conflict(
          ResponseMessages.CATEGORY.ALREADY_EXISTS);
      }
      const newCategory = await this.repo.create<ApiEngineKeyValueCategory, Partial<ApiEngineKeyValueCategory>>(
        'apiEngineKeyValueCategory',
        {
          categoryName: dto.categoryName,
          code: dto.code,
          description: dto.description,
          isActive: dto.isActive ?? true,
        }
      );
      this.logger.info(
        { action: 'CREATE_CATEGORY_SUCCESS', categoryId: newCategory.id },
        `Category "${dto.categoryName}" created successfully`,
      );
      if (dto.parentCategoryId) {
        if (dto.parentCategoryId === newCategory.id) {
          this.logger.warn(
            {
              action: 'CREATE_CATEGORY_SELF_PARENT',
              categoryId: newCategory.id,
            },
            'Category cannot be its own parent',
          );
          return ResponseFactory.conflict(
            ResponseMessages.CATEGORY.SELF_PARENT
          );
        }

        const parentExists = await this.repo.findFirst<ApiEngineKeyValueCategory>(
          'apiEngineKeyValueCategory',
          { id: dto.parentCategoryId, isDeleted: false }
        );

        if (!parentExists) {
          this.logger.warn(
            {
              action: 'CREATE_CATEGORY_PARENT_NOT_FOUND',
              parentCategoryId: dto.parentCategoryId,
            },
            `Parent category ID ${dto.parentCategoryId} not found`,
          );
          return ResponseFactory.notFound(
            ResponseMessages.CATEGORY.NOT_FOUND);
        }

        const descendants: string[] = [];
        const queue: string[] = [newCategory.id];

        while (queue.length > 0) {
          const currentId = queue.shift()!;
          const children = await this.repo.findAll<ApiEngineCategoryRelation>(
            'apiEngineCategoryRelation',
            { where: { parentCategoryId: currentId, isActive: true } }
          );

          for (const child of children) {
            if (!descendants.includes(child.childCategoryId)) {
              descendants.push(child.childCategoryId);
              queue.push(child.childCategoryId);
            }
          }
        }

        if (descendants.includes(dto.parentCategoryId)) {
          this.logger.error(
            {
              action: 'CREATE_CATEGORY_CIRCULAR_RELATION',
              categoryId: newCategory.id,
              parentCategoryId: dto.parentCategoryId,
            },
            'Circular relation detected between category and parent',
          );
          return ResponseFactory.conflict(ResponseMessages.CATEGORY.CIRCULAR_RELATION)
        }
        await this.repo.create<ApiEngineCategoryRelation, Partial<ApiEngineCategoryRelation>>(
          'apiEngineCategoryRelation',
          {
            childCategoryId: newCategory.id,
            parentCategoryId: dto.parentCategoryId,
            isActive: true,
          }
        );
      }
      await this.auditHelper.log({
        entityTypeId: 'apiEngineKeyValueCategory',
        entityId: newCategory.id,
        actionDesc: 'CREATE',
        sourceService: 'api-engine-svc',
        severity: 'INFO',
        deltaData: newCategory,
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
        performedByName: meta?.username,
        performedBy: meta?.createdBy,
        eventCategory: 'DOMAIN',
      }).catch(err => this.logger.error({ action: 'AUDIT_LOG_FAILED', error: err.message }));
      return this.keyvaluecategoryToResponse(newCategory);
    } catch (error) {
      this.logger.error(
        { action: 'CREATE_CATEGORY_ERROR', error: error.message },
        'Failed to create category',
      );
      await this.auditHelper.log({
        entityTypeId: 'apiEngineKeyValueCategory',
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
      }).catch(err => this.logger.error({ action: 'AUDIT_LOG_FAILED', error: err.message }));
      throw error;
    }
  }

  async getApiEngineKeyValueCategory(id: string, meta?: any) {
    try {
      const category =
        await this.repo.findActiveById<ApiEngineKeyValueCategory>(
          'apiEngineKeyValueCategory',
          id
        );

      if (!category) {
        return ResponseFactory.notFound(
          ResponseMessages.CATEGORY.NOT_FOUND
        );
      }

      const parentRelation =
        await this.repo.findFirst<ApiEngineCategoryRelation>(
          'apiEngineCategoryRelation',
          {
            childCategoryId: id,
            isActive: true,
            isDeleted: false,
          }
        );

      let parentCategory: ApiEngineKeyValueCategory | null = null;

      if (
        parentRelation?.parentCategoryId &&
        parentRelation.parentCategoryId !== id
      ) {
        parentCategory =
          await this.repo.findFirst<ApiEngineKeyValueCategory>(
            'apiEngineKeyValueCategory',
            {
              id: parentRelation.parentCategoryId,
              isDeleted: false,
            }
          );
      }

      const item = {
        ...category,
        parentCategoryId: parentCategory?.id || null,
        parent: parentCategory || null,
      };

      const result = this.keyvaluecategoryToResponse(item);


      if (meta?.authorization) {
        this.auditHelper
          .log({
            entityTypeId: 'apiEngineKeyValueCategory',
            entityId: id,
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
          })
          .catch((err) =>
            this.logger.error({
              action: 'AUDIT_LOG_FAILED',
              error: err.message,
            })
          );
      }

      this.logger.info(
        {
          action: 'GET_GENERAL_KEY_VALUE_CATEGORY_SUCCESS',
          categoryId: id,
        },
        'Successfully fetched category'
      );

      return result;
    } catch (error) {
      this.logger.error(
        {
          action: 'GET_GENERAL_KEY_VALUE_CATEGORY_ERROR',
          categoryId: id,
          error: error.message,
          stack: error.stack,
        },
        'Error fetching category'
      );

      if (meta?.authorization) {
        this.auditHelper
          .log({
            entityTypeId: 'apiEngineKeyValueCategory',
            entityId: id,
            actionDesc: 'VIEW',
            sourceService: 'api-engine-svc',
            severity: 'ERROR',
            metadata: {
              error: error.message,
              stack: error.stack,
            },
            requestId: meta?.requestId,
            correlationId: meta?.correlationId,
            ipAddress: meta?.ipAddress,
            userAgent: meta?.userAgent,
            performedByName: meta?.username,
            performedBy: meta?.createdBy,
            eventCategory: 'DOMAIN',
          })
          .catch(() => { });
      }

      throw error;
    }
  }


 async listApiEngineKeyValueCategory(pagination: {
  page?: number;
  limit?: number;
  filters?: Record<string, any>;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  searchTerm?: string;
  dropdown?: boolean;
}) {
  try {
    const {
      page = 1,
      limit = 10,
      filters = {},
      sortBy = 'createdAt',
      sortOrder = 'desc',
      searchTerm,
      dropdown = false,
    } = pagination;

    const safeLimit = Math.min(limit, 100);
    const safePage = Math.max(page, 1);

    const { parentCategoryId, ...otherFilters } = filters;
    let childIds: string[] | undefined;

    /* ---------------- Parent filter ---------------- */
    if (parentCategoryId) {
      const parentRelations =
        await this.repo.findAll<ApiEngineCategoryRelation>(
          'apiEngineCategoryRelation',
          {
            where: {
              parentCategoryId,
              isDeleted: false,
            },
          }
        );

      childIds = parentRelations.map(r => r.childCategoryId);

      if (childIds.length === 0) {
        return {
          items: [],
          total: 0,
          page: safePage,
          totalPages: 0,
          limit: safeLimit,
        };
      }
    }

    /* ---------------- Build query ---------------- */
    const { where, orderBy, take, skip, select } =
      buildQueryOptions({
        entityName: 'apiEngineKeyValueCategory',
        filters: otherFilters,
        searchTerm,
        sortBy,
        sortOrder,
        page: safePage,
        limit: safeLimit,
        dropdown,
        deletedField: 'isDeleted',
      });

    where.isDeleted = false;
    if (childIds) where.id = { in: childIds };

    const query: any = { where, orderBy };

    if (select && Object.keys(select).length > 0) query.select = select;
    if (!dropdown) {
      if (take) query.take = take;
      if (skip) query.skip = skip;
    }

    /* ---------------- Fetch data ---------------- */
    const [items, total] = await Promise.all([
      this.repo.findAll<ApiEngineKeyValueCategory>(
        'apiEngineKeyValueCategory',
        query
      ),
      this.repo.count<ApiEngineKeyValueCategory>(
        'apiEngineKeyValueCategory',
        where
      ),
    ]);

    /* ---------------- Dropdown ---------------- */
    if (dropdown) {
      return {
        items: items.map(i => ({
          id: i.id,
          categoryName: i.categoryName,
          code: i.code,
        })),
        total,
        page: safePage,
        totalPages: Math.ceil(total / safeLimit),
        limit: safeLimit,
      };
    }

    /* ---------------- Parent relations ---------------- */
    const itemIds = items.map(i => i.id);

    const relations =
      itemIds.length > 0
        ? await this.repo.findAll<ApiEngineCategoryRelation>(
            'apiEngineCategoryRelation',
            {
              where: {
                childCategoryId: { in: itemIds },
                isDeleted: false,
              },
            }
          )
        : [];

    const parentIds = [
      ...new Set(relations.map(r => r.parentCategoryId)),
    ];

    const parentCategories =
      parentIds.length > 0
        ? await this.repo.findAll<ApiEngineKeyValueCategory>(
            'apiEngineKeyValueCategory',
            {
              where: {
                id: { in: parentIds },
                isDeleted: false,
              },
            }
          )
        : [];

    const parentMap = new Map(
      parentCategories.map(p => [p.id, p])
    );

    /* ---------------- Map response ---------------- */
    const result = items.map(item => {
      const relation = relations.find(
        r => r.childCategoryId === item.id
      );
      const parent = relation
        ? parentMap.get(relation.parentCategoryId)
        : null;

      return {
        ...item,
        parentCategoryId: parent?.id ?? null,
        parentCategory: parent
          ? {
              id: parent.id,
              categoryName: parent.categoryName,
            }
          : null,
      };
    });

    return {
      items: result,
      total,
      page: safePage,
      totalPages: Math.ceil(total / safeLimit),
      limit: safeLimit,
    };
  } catch (error) {
    this.logger.error(
      {
        action: 'LIST_API_ENGINE_KEYVALUE_CATEGORY_ERROR',
        error: error.message,
        stack: error.stack,
      },
      'Error listing api engine key value category'
    );
    throw error;
  }
}



  async updateApiEngineKeyValueCategory(
    id: string,
    dto: UpdateApiEngineKeyValueCategoryDto,
    meta?: any

  ) {
    try {
      const existing = await this.repo.findFirst<ApiEngineKeyValueCategory>(
        'apiEngineKeyValueCategory',
        { id, isDeleted: false },
      );

      if (!existing) {
        this.logger.warn({
          action: 'UPDATE_APIL_KEY_VALUE_CATEGORY_NOT_FOUND',
          financerId: id,
        }, 'Api key value category not found for update');
        return ResponseFactory.notFound(ResponseMessages.CATEGORY.NOT_FOUND);
      }

      if (dto.categoryName && dto.categoryName !== existing.categoryName) {
        const duplicate = await this.repo.findFirst<ApiEngineKeyValueCategory>(
          'apiEngineKeyValueCategory',
          { categoryName: dto.categoryName, isDeleted: false },
        );
        if (duplicate) {
          this.logger.warn(
            { action: 'UPDATE_CATEGORY_DUPLICATE', categoryName: dto.categoryName },
            `Category name "${dto.categoryName}" already exists`
          );
          return ResponseFactory.conflict(ResponseMessages.CATEGORY.ALREADY_EXISTS);
        }
      }

      if (dto.parentCategoryId) {
        if (dto.parentCategoryId === id) {
          this.logger.warn(
            { action: 'UPDATE_CATEGORY_SELF_PARENT', categoryId: id },
            'Category cannot be its own parent'
          );
          return ResponseFactory.conflict(ResponseMessages.CATEGORY.SELF_PARENT);
        }

        const parentExists = await this.repo.findFirst<ApiEngineKeyValueCategory>(
          'apiEngineKeyValueCategory',
          { id: dto.parentCategoryId, isDeleted: false },
        );

        if (!parentExists) {
          this.logger.warn(
            { action: 'UPDATE_CATEGORY_PARENT_NOT_FOUND', parentCategoryId: dto.parentCategoryId },
            'Parent category not found'
          );
          return ResponseFactory.notFound(ResponseMessages.CATEGORY.NOT_FOUND);
        }

        const descendants: string[] = [];
        const queue: string[] = [id];

        while (queue.length > 0) {
          const current = queue.shift()!;
          const children = await this.repo.findAll<ApiEngineCategoryRelation>(
            'apiEngineCategoryRelation',
            { where: { parentCategoryId: current, isActive: true } },
          );

          for (const child of children) {
            if (!descendants.includes(child.childCategoryId)) {
              descendants.push(child.childCategoryId);
              queue.push(child.childCategoryId);
            }
          }
        }

        if (descendants.includes(dto.parentCategoryId)) {
          this.logger.error(
            { action: 'UPDATE_CATEGORY_CIRCULAR_RELATION', categoryId: id },
            'Circular relation detected between category and parent'
          );
          return ResponseFactory.conflict(ResponseMessages.CATEGORY.CIRCULAR_RELATION);
        }

        const existingRelation = await this.repo.findFirst<ApiEngineCategoryRelation>(
          'apiEngineCategoryRelation',
          { childCategoryId: id, isActive: true },
        );

        if (existingRelation) {
          await this.repo.update<ApiEngineCategoryRelation, Partial<ApiEngineCategoryRelation>>(
            'apiEngineCategoryRelation',
            { childCategoryId: id },
            { parentCategoryId: dto.parentCategoryId },
          );
        } else {
          await this.repo.create<ApiEngineCategoryRelation, Partial<ApiEngineCategoryRelation>>(
            'apiEngineCategoryRelation',
            { childCategoryId: id, parentCategoryId: dto.parentCategoryId, isActive: true },
          );
          this.logger.info(
            {
              action: 'CREATE_CATEGORY_RELATION_SUCCESS',
              childCategoryId: id,
              parentCategoryId: dto.parentCategoryId,
            },
            'Created new parent-child category relation'
          );
        }
      }

      const updated = await this.repo.update<ApiEngineKeyValueCategory, Partial<ApiEngineKeyValueCategory>>(
        'apiEngineKeyValueCategory',
        { id },
        {
          categoryName: dto.categoryName ?? existing.categoryName,
          code: dto.code ?? existing.code,
          description: dto.description ?? existing.description,
          isActive: dto.isActive ?? existing.isActive,
        },
      );
      this.logger.info(
        { action: 'UPDATE_CATEGORY_SUCCESS', categoryId: updated.id },
        `Category "${updated.categoryName}" updated successfully`
      );
      await this.auditHelper.log({
        entityTypeId: 'apiEngineKeyValueCategory',
        entityId: updated.id,
        actionDesc: 'UPDATE',
        sourceService: 'api-engine-svc',
        severity: 'INFO',
        fullBeforeData: existing,
        fullAfterData: {
          ...updated,
        },
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
        performedByName: meta?.username,
        performedBy: meta?.createdBy,
        eventCategory: 'DOMAIN',
      }).catch(err => this.logger.error({ action: 'AUDIT_LOG_FAILED', error: err.message }));
      return this.keyvaluecategoryToResponse(updated)
    } catch (error) {
      this.logger.error(
        { action: 'UPDATE_CATEGORY_ERROR', error: error.message },
        'Failed to update category'
      );
      await this.auditHelper.log({
        entityTypeId: 'apiEngineKeyValueCategory',
        actionDesc: 'UPDATE',
        entityId: id,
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

  async deleteApiEnginekeyValueCategory(ids: string[] | string, meta?: any) {
    try {
      const idArray = Array.isArray(ids) ? ids.filter(Boolean) : [ids].filter(Boolean);

      const existingCategories = await this.repo.findAll<ApiEngineKeyValueCategory>(
        'apiEngineKeyValueCategory',
        { where: { id: { in: idArray }, isDeleted: false } }
      );

      if (!existingCategories.length) {
        return ResponseFactory.notFound('No active categories found for the given IDs.');
      }

      const foundIds = existingCategories.map(cat => cat.id);
      const notFoundIds = idArray.filter(id => !foundIds.includes(id));

      if (notFoundIds.length > 0) {
        this.logger.warn({
          action: 'DELETE_API_ENGINE_KEY_VALUE_CATEGORY_PARTIAL_NOT_FOUND',
          notFoundIds,
        }, `Some key value category not found: ${notFoundIds.join(', ')}`);

        return ResponseFactory.notFound(
          `Categories with IDs ${notFoundIds.join(', ')} not found or already deleted.`
        );
      }

      const mappedStores = await this.repo.findAll<{ categoryId: string }>(
        'apiEngineKeyValueStore',
        {
          where: { categoryId: { in: foundIds }, isDeleted: false },
          select: { categoryId: true },
        }
      );

      if (mappedStores.length > 0) {
        const mappedIds = [...new Set(mappedStores.map(store => store.categoryId))];
        return ResponseFactory.conflict(
          `Cannot delete categories with IDs ${mappedIds.join(', ')} — they are linked to key-value stores.`
        );
      }

      await this.repo.updateMany(
        'apiEngineCategoryRelation',
        {
          OR: [
            { parentCategoryId: { in: foundIds } },
            { childCategoryId: { in: foundIds } },
          ],
        },
        { isDeleted: true, isActive: false, updatedAt: new Date() }
      );
      this.logger.info({
        action: 'DELETE_API_ENGINE_KEY_VALUE_CATEGORY_SUCCESS',
        deletedIds: foundIds,
      }, 'key value category soft deleted successfully');

      await this.repo.updateMany(
        'apiEngineKeyValueCategory',
        { id: { in: foundIds } },
        { isDeleted: true, isActive: false, updatedAt: new Date() }
      );
      this.logger.info({
        action: 'DELETE_API_ENGINE_KEY_VALUE_CATEGORY_SUCCESS',
        deletedIds: foundIds,
      }, 'Api engine key value category(s) soft deleted successfully');
      await this.auditHelper.log({
        entityTypeId: 'apiEngineKeyValueCategory',
        entityId: foundIds.join(','),
        actionDesc: 'DELETE',
        sourceService: 'api-engine-svc',
        severity: 'INFO',
        deltaData: { deletedIds: foundIds },
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
        performedByName: meta?.username,
        performedBy: meta?.createdBy,
        eventCategory: 'DOMAIN',
      }).catch(err => this.logger.error({ action: 'AUDIT_LOG_FAILED', error: err.message }));
    } catch (error) {
      await this.auditHelper.log({
        entityTypeId: 'apiEngineKeyValueCategory',
        actionDesc: 'DELETE',
        entityId: Array.isArray(ids) ? ids.join(',') : ids,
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



}
