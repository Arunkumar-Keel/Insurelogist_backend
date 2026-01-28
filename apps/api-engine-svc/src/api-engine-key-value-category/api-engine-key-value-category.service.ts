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
  ) {}
  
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
      return newCategory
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
      await this.repo.findFirst<ApiEngineKeyValueCategory>(
        'apiEngineKeyValueCategory',
        { id, isDeleted: false }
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

   
   
    

    const result = {
      id: category.id,
      categoryName: category.categoryName ?? '',
      description: category.description ?? '',
      code: category.code ?? '',
      isActive: Boolean(category.isActive),
      isDeleted: Boolean(category.isDeleted),

      createdAt: category.createdAt
        ? category.createdAt.toISOString()
        : '',
      updatedAt: category.updatedAt
        ? category.updatedAt.toISOString()
        : '',

      parentCategoryId: parentCategory?.id ?? null,
      parentCategory: parentCategory
        ? {
            id: parentCategory.id,
            categoryName: parentCategory.categoryName ?? '',
          }
        : null,

    };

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
        .catch(() => {});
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
    } = pagination || {};

    const { parentCategoryId, ...otherFilters } = filters || {};

   
    const cleanedFilters =
      otherFilters && typeof otherFilters === 'object'
        ? Object.fromEntries(
            Object.entries(otherFilters).filter(
              ([_, v]) => v !== '' && v !== null && v !== undefined
            )
          )
        : {};

    let childIds: string[] | undefined;

   
    if (parentCategoryId) {
      const parentRelations =
        (await this.repo.findAll<ApiEngineCategoryRelation>(
          'apiEngineCategoryRelation',
          {
            where: {
              parentCategoryId,
              isDeleted: false,
            },
          }
        )) || [];

      childIds = parentRelations
        .map(r => r?.childCategoryId)
        .filter(Boolean) as string[];

      if (!childIds.length) {
        return {
          items: [],
          total: 0,
          page,
          totalPages: 0,
          limit,
        };
      }
    }

   
    const queryOptions =
      buildQueryOptions({
        entityName: 'apiEngineKeyValueCategory',
        filters: cleanedFilters,
        searchTerm,
        sortBy,
        sortOrder,
        page,
        limit,
        dropdown,
        deletedField: 'isDeleted',
      }) || {};

    let {
      where = {},
      orderBy,
      take,
      skip,
      select,
    } = queryOptions as any;

    // Always enforce non-deleted data
    where = {
      ...(where || {}),
      isDeleted: false,
    };

    if (childIds) {
      where.id = { in: childIds };
    }

    const query: any = {
      where,
      orderBy,
    };

    if (select && Object.keys(select).length) query.select = select;

    if (!dropdown) {
      if (typeof take === 'number') query.take = take;
      if (typeof skip === 'number') query.skip = skip;
    }

  
    const items =
      (await this.repo.findAll<ApiEngineKeyValueCategory>(
        'apiEngineKeyValueCategory',
        query
      )) || [];

  
    const total =
      (await this.repo.count<ApiEngineKeyValueCategory>(
        'apiEngineKeyValueCategory',
        where
      )) || 0;

    
    if (dropdown) {
      return {
        items: items.map(i => ({
          id: i?.id ?? null,
          categoryName: i?.categoryName ?? null,
        })),
        total,
        page,
        totalPages: Math.ceil(total / limit),
        limit,
      };
    }

   
    const itemIds = items.map(i => i?.id).filter(Boolean) as string[];

    const relations =
      itemIds.length
        ? (await this.repo.findAll<ApiEngineCategoryRelation>(
            'apiEngineCategoryRelation',
            {
              where: {
                isDeleted: false,
                OR: [
                  { childCategoryId: { in: itemIds } },
                  { parentCategoryId: { in: itemIds } },
                ],
              },
            }
          )) || []
        : [];

   
    const relatedCategoryIds = new Set<string>();

    relations.forEach(r => {
      if (r?.parentCategoryId) relatedCategoryIds.add(r.parentCategoryId);
      if (r?.childCategoryId) relatedCategoryIds.add(r.childCategoryId);
    });

   
    const relatedCategories =
      relatedCategoryIds.size
        ? (await this.repo.findAll<ApiEngineKeyValueCategory>(
            'apiEngineKeyValueCategory',
            {
              where: {
                id: { in: Array.from(relatedCategoryIds) },
                isDeleted: false,
              },
            }
          )) || []
        : [];

    const categoryMap = Object.fromEntries(
      relatedCategories.map(c => [c.id, c])
    );

    
    const result = items.map(item => {
      const parentRel = relations.find(
        r => r?.childCategoryId === item?.id
      );

      const childRels = relations.filter(
        r => r?.parentCategoryId === item?.id
      );

      return {
        ...item,
        parentCategoryId: parentRel?.parentCategoryId ?? null,
        parentCategory: parentRel
          ? {
              id: parentRel.parentCategoryId,
              categoryName:
                categoryMap[parentRel.parentCategoryId]?.categoryName ?? null,
            }
          : null,
        children: childRels.map(r => ({
          id: r?.childCategoryId ?? null,
          categoryName:
            categoryMap[r?.childCategoryId]?.categoryName ?? null,
        })),
      };
    });

   
    return {
      items: result,
      total,
      page,
      totalPages: Math.ceil(total / limit),
      limit,
    };
  } catch (error) {
    this.logger?.error?.(
      {
        action: 'LIST_API_ENGINE_KEYVALUE_CATEGORY_ERROR',
        error: error?.message,
        stack: error?.stack,
      },
      'Error occurred while listing api engine key value category'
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
      return updated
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
