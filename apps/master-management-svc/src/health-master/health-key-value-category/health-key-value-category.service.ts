import { Inject, Injectable } from '@nestjs/common';
import { CreateKeyValueCategoryDto, UpdateKeyValueCategoryDto } from './dto/health-key-value-categ.dto';
import { RpcException } from '@nestjs/microservices';
import { status } from '@grpc/grpc-js';
import { buildQueryOptions } from '@app/shared/utils/query-utils';
import { RepositoryService } from '@app/shared/repositories/prisma.respository';
import { ResponseMessages } from '@app/shared/utils/response-messages';
import { HealthCategoryRelation, HealthKeyValueCategory } from './interface/health-key-value-categ.interface';
import { AuditPublisher } from '@app/shared/audit-log/audit-publisher';
import type { Logger } from 'pino';
import { ResponseFactory } from '@app/shared';

@Injectable()
export class HealthKeyValueCategoryService {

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
      parentCategory: item?.parent ? {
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

  async createCategory(payload: { meta?: any } & CreateKeyValueCategoryDto) {
    const { meta, ...dto } = payload;
    try {
      const existingCategory = await this.repo.findFirst<HealthKeyValueCategory>(
        'healthKeyValueCategory',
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

      const newCategory = await this.repo.create<HealthKeyValueCategory, Partial<HealthKeyValueCategory>>(
        'healthKeyValueCategory',
        {
          categoryName: dto.categoryName,
          code: dto.code,
          description: dto.description,
          isActive: dto.isActive ?? true,
          createdBy: meta?.createdBy,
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

        const parentExists = await this.repo.findFirst<HealthKeyValueCategory>(
          'healthKeyValueCategory',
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
          const children = await this.repo.findAll<HealthCategoryRelation>(
            'HealthCategoryRelation',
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

        await this.repo.create<HealthCategoryRelation, Partial<HealthCategoryRelation>>(
          'healthCategoryRelation',
          {
            childCategoryId: newCategory.id,
            parentCategoryId: dto.parentCategoryId,
            isActive: true,
            createdBy: meta?.createdby
          }
        );
      }
      await this.auditHelper.log({
        entityTypeId: 'healthKeyValueCategory',
        entityId: newCategory.id,
        actionDesc: 'CREATE',
        sourceService: 'master-management-svc',
        severity: 'INFO',
        deltaData: newCategory,
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
        performedByName: meta?.username,
        performedBy: meta?.createdBy,
        eventCategory: 'DOMAIN',
      });
      return this.keyvaluecategoryToResponse(newCategory);
    }
    catch (error) {
      this.logger.error(
        { action: 'CREATE_CATEGORY_ERROR', error: error.message },
        'Failed to create category',
      );
      await this.auditHelper.log({
        entityTypeId: 'healthKeyValueCategory',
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
      });
      throw error;
    }
  }

  async getCategoryKeyValue(id: string, meta?: any) {
    try {
      const category = await this.repo.findActiveById<HealthKeyValueCategory>(
        'healthKeyValueCategory',
        id
      );

      if (!category) {
        return ResponseFactory.notFound(
          ResponseMessages.CATEGORY.NOT_FOUND);
      }

      const parentRelation = await this.repo.findAll<HealthCategoryRelation>(
        'healthCategoryRelation',
        {
          where: {
            childCategoryId: id,
            isActive: true,
            isDeleted: false,
          },
        }
      );
      let parentCategory: HealthKeyValueCategory | null = null;

      if (parentRelation.length > 0) {
        const validRelation = parentRelation.find(
          (cr) => cr.parentCategoryId !== id
        );

        if (validRelation) {
          parentCategory = await this.repo.findFirst<HealthKeyValueCategory>(
            'healthKeyValueCategory',
            { id: validRelation.parentCategoryId, isDeleted: false }
          );
        }
      }
      const item = {
        ...category,
        parentCategoryId: parentCategory?.id || null,
        parent: parentCategory || null,
      };
      const result = this.keyvaluecategoryToResponse(item);
      this.logger.info({
        action: 'GET_HEALTH_KEY_VALUE_CATEGORY_SUCCESS',
        categoryId: id,
      }, 'Successfully fetched health key value category details');
      if (meta?.authorization) {
        await this.auditHelper.log({
          entityTypeId: 'healthKeyValueCategory',
          entityId: id,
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
        });
      }
      return result;
    } catch (error) {
      this.logger.error({
        action: 'GET_HEALTH_KEY_VALUE_CATEGORY_ERROR',
        financerId: id,
        error: error.message,
        stack: error.stack,
      }, 'Error fetching health key value category details');
      if (meta?.authorization) {
        await this.auditHelper.log({
          entityTypeId: 'healthKeyValueCategory',
          entityId: id,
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
        });
      }
      throw error;
    }
  }

  async listCategoryValue(pagination: {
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

      const { parentCategoryId, ...childFilters } = filters;

      let childIds: string[] | undefined;

      if (parentCategoryId) {
        const relations = await this.repo.findAll<HealthCategoryRelation>(
          'healthCategoryRelation',
          {
            where: {
              parentCategoryId,
              isActive: true,
              isDeleted: false,
            },
          }
        );

        childIds = relations.map(r => r.childCategoryId);

        if (!childIds.length) {
          return {
            items: [],
            total: 0,
            currentPage: page,
            totalPages: 0,
            limit,
          };
        }
      }

      const options = buildQueryOptions({
        entityName: 'healthKeyValueCategory',
        filters: childFilters,
        searchTerm,
        sortBy,
        sortOrder,
        page,
        limit,
        dropdown,
        deletedField: 'isDeleted',
      });

      const where: any = {
        ...(options.where || {}),
        isDeleted: false,
        ...(childIds ? { id: { in: childIds } } : {}),
      };

      const query: any = {
        where,
        orderBy: options.orderBy,
      };

      if (options.select) query.select = options.select;
      if (!dropdown) {
        if (options.take) query.take = options.take;
        if (options.skip) query.skip = options.skip;
      }

      const [items, total] = await Promise.all([
        this.repo.findAll<HealthKeyValueCategory>('healthKeyValueCategory', query),
        this.repo.count<HealthKeyValueCategory>('healthKeyValueCategory', where),
      ]);

      if (dropdown) {
        return {
          items: items.map(i => ({
            id: i.id,
            categoryName: i.categoryName,
          })),
          total,
          currentPage: page,
          totalPages: Math.ceil(total / limit),
          limit,
        };
      }

      const relations = await this.repo.findAll<HealthCategoryRelation>(
        'healthCategoryRelation',
        {
          where: {
            childCategoryId: { in: items.map(i => i.id) },
            isActive: true,
            isDeleted: false,
          },
        }
      );

      const parentIds = [...new Set(relations.map(r => r.parentCategoryId))];

      const parents = parentIds.length
        ? await this.repo.findAll<HealthKeyValueCategory>('healthKeyValueCategory', {
          where: { id: { in: parentIds }, isDeleted: false },
        })
        : [];

      const parentMap = new Map(parents.map(p => [p.id, p]));
      const relationMap = new Map(
        relations.map(r => [r.childCategoryId, r.parentCategoryId])
      );

      const finalItems = items.map(item => {
        const parentId = relationMap.get(item.id);
        const parent = parentId ? parentMap.get(parentId) : null;

        return this.keyvaluecategoryToResponse({
          ...item,
          parentCategoryId: parent?.id || null,
          parent: parent || null,
        });
      });

      return {
        items: finalItems,
        total,
        currentPage: page,
        totalPages: Math.ceil(total / limit),
        limit,
      };
    } catch (error) {
      this.logger.error(
        {
          action: 'LIST_HEALTH_KEY_VALUE_CATEGORY_ERROR',
          error: error.message,
          stack: error.stack,
        },
        'Error occurred while listing health key value category'
      );
      throw error;
    }
  }


  async updateCategoryKeyValue(
    id: string,
    dto: UpdateKeyValueCategoryDto,
    meta?: any
  ) {
    try {
      const existingCategory =
        await this.repo.findFirst<HealthKeyValueCategory>(
          'healthKeyValueCategory',
          { id, isDeleted: false }
        );

      if (!existingCategory) {
        this.logger.warn(
          {
            action: 'UPDATE_HEALTH_KEY_VALUE_CATEGORY_NOT_FOUND',
            financerId: id,
          },
          'Health key value category not found for update'
        );
        return ResponseFactory.notFound(ResponseMessages.CATEGORY.NOT_FOUND);
      }

      /* ---------- DUPLICATE NAME CHECK ---------- */
      if (dto.categoryName) {
        const existingWithName =
          await this.repo.findFirst<HealthKeyValueCategory>(
            'healthKeyValueCategory',
            {
              categoryName: dto.categoryName,
              isDeleted: false,
              id: { not: id } as any,
            }
          );

        if (existingWithName) {
          throw new RpcException({
            code: status.ALREADY_EXISTS,
            message: ResponseMessages.CATEGORY.ALREADY_EXISTS,
          });
        }
      }

      /* ---------- PARENT CATEGORY HANDLING ---------- */
      if (dto.parentCategoryId) {
        if (dto.parentCategoryId === id) {
          return ResponseFactory.conflict(
            ResponseMessages.CATEGORY.SELF_PARENT
          );
        }

        const parentExists =
          await this.repo.findFirst<HealthKeyValueCategory>(
            'healthKeyValueCategory',
            { id: dto.parentCategoryId, isDeleted: false }
          );

        if (!parentExists) {
          return ResponseFactory.notFound(
            ResponseMessages.CATEGORY.NOT_FOUND
          );
        }

        /* ---------- CIRCULAR CHECK (UNCHANGED) ---------- */
        const queue = [id];
        const descendants: string[] = [];

        while (queue.length) {
          const currentId = queue.shift()!;
          const children =
            await this.repo.findAll<HealthCategoryRelation>(
              'healthCategoryRelation',
              {
                where: {
                  parentCategoryId: currentId,
                  isActive: true,
                },
              }
            );

          for (const child of children) {
            if (!descendants.includes(child.childCategoryId)) {
              descendants.push(child.childCategoryId);
              queue.push(child.childCategoryId);
            }
          }
        }

        if (descendants.includes(dto.parentCategoryId)) {
          return ResponseFactory.conflict(
            ResponseMessages.CATEGORY.CIRCULAR_RELATION
          );
        }

        /* ---------- RELATION UPSERT LOGIC ---------- */
        const existingRelation =
          await this.repo.findFirst<HealthCategoryRelation>(
            'healthCategoryRelation',
            { childCategoryId: id, isActive: true }
          );

        if (existingRelation) {
          // 🔧 FIX: updateMany instead of update
          await this.repo.updateMany<
            HealthCategoryRelation,
            Partial<HealthCategoryRelation>
          >(
            'healthCategoryRelation',
            { childCategoryId: id, isActive: true },
            { parentCategoryId: dto.parentCategoryId }
          );
        } else {
          await this.repo.create<
            HealthCategoryRelation,
            Partial<HealthCategoryRelation>
          >('healthCategoryRelation', {
            childCategoryId: id,
            parentCategoryId: dto.parentCategoryId,
            isActive: true,
          });
        }
      } else {
        /* ---------- REMOVE PARENT (DEACTIVATE RELATIONS) ---------- */
        const activeRelations =
          await this.repo.findAll<HealthCategoryRelation>(
            'healthCategoryRelation',
            {
              where: { childCategoryId: id, isActive: true },
            }
          );

        for (const relation of activeRelations) {
          // 🔧 FIX: updateMany because where is NOT unique
          await this.repo.updateMany<
            HealthCategoryRelation,
            Partial<HealthCategoryRelation>
          >(
            'healthCategoryRelation',
            {
              childCategoryId: relation.childCategoryId,
              parentCategoryId: relation.parentCategoryId,
            },
            { isActive: false }
          );
        }
      }

      /* ---------- UPDATE CATEGORY ---------- */
      const updatedCategory =
        await this.repo.update<
          HealthKeyValueCategory,
          Partial<HealthKeyValueCategory>
        >(
          'healthKeyValueCategory',
          { id },
          {
            categoryName:
              dto.categoryName ?? existingCategory.categoryName,
            code: dto.code ?? existingCategory.code,
            description:
              dto.description ?? existingCategory.description,
            isActive:
              typeof dto.isActive === 'boolean'
                ? dto.isActive
                : existingCategory.isActive,
            updatedAt: new Date(),
            updatedBy: meta?.createdBy,
          }
        );

      await this.auditHelper.log({
        entityTypeId: 'healthKeyValueCategory',
        entityId: updatedCategory.id,
        actionDesc: 'UPDATE',
        sourceService: 'master-management-svc',
        severity: 'INFO',
        fullBeforeData: existingCategory,
        fullAfterData: updatedCategory,
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
        performedByName: meta?.username,
        performedBy: meta?.createdBy,
        eventCategory: 'DOMAIN',
      });

      return this.keyvaluecategoryToResponse(updatedCategory);
    } catch (error) {
      this.logger.error(
        { action: 'UPDATE_CATEGORY_ERROR', error: error.message },
        'Failed to update category'
      );

      await this.auditHelper.log({
        entityTypeId: 'healthKeyValueCategory',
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
      });

      throw error;
    }
  }


  async deleteCategorykeyValue(ids: string[] | string, meta?: any) {
    try {
      const idArray = Array.isArray(ids) ? ids : [ids];

      const existingCategories = await this.repo.findAll<HealthKeyValueCategory>(
        'healthKeyValueCategory',
        {
          where: {
            id: { in: idArray },
            isDeleted: false,
          },
        }
      );

      if (!existingCategories.length) {
        return ResponseFactory.notFound('No active categories found for the given IDs.');

      }

      const foundIds = existingCategories.map(cat => cat.id);
      const notFoundIds = idArray.filter(id => !foundIds.includes(id));

      if (notFoundIds.length > 0) {
        this.logger.warn({
          action: 'DELETE_HEALTH_KEY_VALUE_CATEGORY_PARTIAL_NOT_FOUND',
          notFoundIds,
        }, `Some key value category not found: ${notFoundIds.join(', ')}`);

        return ResponseFactory.notFound(
          `Categories with IDs ${notFoundIds.join(', ')} not found or already deleted.`
        );
      }

      const mappedStores = await this.repo.findAll<{ categoryId: string }>(
        'healthKeyValueStore',
        {
          where: {
            categoryId: { in: foundIds },
            isDeleted: false,
          },
          select: { categoryId: true },
        }
      );

      if (mappedStores.length > 0) {
        const mappedIds = [...new Set(mappedStores.map(store => store.categoryId))];
        throw new RpcException({
          code: status.FAILED_PRECONDITION,
          message: `Cannot delete categories with IDs ${mappedIds.join(', ')} — they are linked to key-value stores.`,
        });
      }
      this.logger.info({
        action: 'DELETE_HEALTH_KEY_VALUE_CATEGORY_SUCCESS',
        deletedIds: foundIds,
      }, 'key value category soft deleted successfully');

      await this.repo.updateMany(
        'healthCategoryRelation',
        {
          OR: [
            { parentCategoryId: { in: foundIds } },
            { childCategoryId: { in: foundIds } },
          ],
        },
        {
          isDeleted: true,
          isActive: false,
          deletedAt: new Date(),
          deletedBy: meta?.createdBy,
        }
      );

      await this.repo.updateMany(
        'healthKeyValueCategory',
        { id: { in: foundIds } },
        {
          isDeleted: true,
          isActive: false,
          updatedAt: new Date(),
        }
      );
      this.logger.info({
        action: 'DELETE_HEALTH_KEY_VALUE_CATEGORY_SUCCESS',
        deletedIds: foundIds,
      }, 'Health key value category(s) soft deleted successfully');
      await this.auditHelper.log({
        entityTypeId: 'healthKeyValueCategory',
        entityId: foundIds.join(','),
        actionDesc: 'DELETE',
        sourceService: 'master-management-svc',
        severity: 'INFO',
        deltaData: { deletedIds: foundIds },
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
        performedByName: meta?.username,
        performedBy: meta?.createdBy,
        eventCategory: 'DOMAIN',
      });
    } catch (error) {
      await this.auditHelper.log({
        entityTypeId: 'healthKeyValueCategory',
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
      });
      throw error;
    }

  }



}
