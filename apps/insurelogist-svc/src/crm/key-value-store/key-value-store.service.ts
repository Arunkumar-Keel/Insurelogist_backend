import { AuditPublisher } from '@app/shared/audit-log/audit-publisher';
import { RepositoryService } from '@app/shared/repositories/prisma.respository';
import { Inject, Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma-service/prisma.service';
import type { Logger } from 'pino';
import { RpcException } from '@nestjs/microservices';
import { status } from '@grpc/grpc-js';
import { ResponseFactory } from '@app/shared';
import { ResponseMessages } from '@app/shared/utils/response-messages';
import { buildQueryOptions } from '@app/shared/utils/query-utils';
import { CreateKeyValueStoreDto, UpdateKeyValueStoreDto } from './dto/key-value-store.dto';
import { CategoryRelation, KeyValueCategory } from '../key-value-category/interface/key-value-category.interface';
import { KeyValueStore } from './interface/key-value-store.interface';

@Injectable()
export class KeyValueStoreService {
   private readonly repo: RepositoryService;
    constructor(private readonly prisma: PrismaService,
      private readonly auditHelper: AuditPublisher,
      @Inject('LOGGER') private readonly logger: Logger,
    ) {
      this.repo = new RepositoryService(prisma);
    }

     async createKeyValueStore(payload: { meta?: any } & CreateKeyValueStoreDto) {
        const { meta, ...dto } = payload;
        try {
          const category = await this.repo.findFirst<KeyValueCategory>(
            'keyValueCategory',
            { id: dto.categoryId, isDeleted: false }
          );
          if (!category) {
            this.logger.warn({
              action: 'CREATE_KEY_VALUE_STORE_CATEGORY_NOT_FOUND',
              categoryId: dto.categoryId,
            }, 'Category not found for key value creation');
    
            return ResponseFactory.notFound(ResponseMessages.CATEGORY.NOT_FOUND);
          }
          const existingKey = await this.repo.findFirst<KeyValueStore>(
            'keyValueStore',
            { categoryId: dto.categoryId, keyName: dto.keyName, isDeleted: false }
          );
          if (dto.parentKeyId) {
            const parent = await this.repo.findFirst<KeyValueStore>(
              'keyValueStore',
              { id: dto.parentKeyId, isDeleted: false }
            );
            if (!parent) {
              return ResponseFactory.notFound(`Parent key with ID ${dto.parentKeyId} not found`);
            }
            if (existingKey) {
              this.logger.warn({
                action: 'CREATE_KEY_VALUE_STORE_DUPLICATE_KEY',
                keyName: dto.keyName,
                categoryId: dto.categoryId,
              }, 'Duplicate key name found in key value store');
              return ResponseFactory.conflict(ResponseMessages.KEY_VALUE.ALREADY_EXISTS);
            }
    
            // Validate parent key if provided
            if (dto.parentKeyId) {
              this.logger.warn({
                action: 'CREATE_KEY_VALUE_STORE_PARENT_NOT_FOUND',
                parentKeyId: dto.parentKeyId,
              }, 'Parent key not found or inactive');
    
              const parentKey = await this.repo.findFirst<KeyValueStore>(
                'keyValueStore',
                { id: dto.parentKeyId, isDeleted: false, isActive: true }
              );
              if (!parentKey) {
                return ResponseFactory.notFound(
                  `Parent key with ID ${dto.parentKeyId} does not exist or is inactive`
                );
              }
            }
          }
          const newStore = await this.repo.create<KeyValueStore, Partial<KeyValueStore>>(
            'keyValueStore',
            {
              categoryId: dto.categoryId,
              keyName: dto.keyName,
              parentKeyId: dto.parentKeyId ?? null,
              code:dto.code,
              sortOrder: dto.sortOrder ?? 0,
              isActive: dto.isActive ?? true,
              createdBy:meta?.createdBy,
            }
          );
          this.logger.info({
            action: 'CREATE_KEY_VALUE_STORE_SUCCESS',
            storeId: newStore.id,
            categoryId: dto.categoryId,
          }, 'key value store created successfully');
          await this.auditHelper.log({
            entityId: newStore.id,
            actionDesc: 'CREATE',
            sourceService: 'insurelogist-service',
            severity: 'INFO',
            fullAfterData: newStore,
            requestId: meta?.requestId,
            correlationId: meta?.correlationId,
            ipAddress: meta?.ipAddress,
            userAgent: meta?.userAgent,
          }).catch(err => this.logger.error({ action: 'AUDIT_LOG_FAILED', error: err.message }));
          return newStore;
        } catch (error) {
          this.logger.error({
            action: 'CREATE_KEY_VALUE_STORE_ERROR',
            categoryId: dto.categoryId,
            error: error.message,
            stack: error.stack,
          }, 'Error occurred while creating  key value store');
          await this.auditHelper.log({
            actionDesc: 'CREATE',
            sourceService: 'insurelogist-service',
            severity: 'ERROR',
            metadata: { error: error.message, stack: error.stack },
            requestId: meta?.requestId,
            correlationId: meta?.correlationId,
            ipAddress: meta?.ipAddress,
            userAgent: meta?.userAgent,
          }).catch(err => this.logger.error({ action: 'AUDIT_LOG_FAILED', error: err.message }));
    
          throw error;
        }
      }
    
    
      async getKeyValueStore(id: string, meta?: any) {
        try {
          const store = await this.repo.findFirst<KeyValueStore>(
            'keyValueStore',
            { id, isDeleted: false }
          );
    
          if (!store) {
            this.logger.warn(
              { action: 'GET_KEY_VALUE_STORE', storeId: id },
              `Key value store with ID ${id} not found`,
            );
            return ResponseFactory.notFound(
               ResponseMessages.KEY_VALUE.NOT_FOUND,
            );
          }
    
          const category = await this.repo.findFirst<KeyValueCategory>(
            'keyValueCategory',
            { id: store.categoryId, isDeleted: false }
          );
          this.logger.info(
            { action: 'GET_KEY_VALUE_STORE_SUCCESS', storeId: id },
            'key value store fetched successfully',
          );
          let parent: KeyValueStore | null = null;
          if (store.parentKeyId) {
            parent = await this.repo.findFirst<KeyValueStore>(
              'keyValueStore',
              { id: store.parentKeyId, isDeleted: false }
            );
          }
          const result = {
            id: store.id,
            categoryId: store.categoryId,
            keyName: store.keyName,
            code:store.code,
            parentKeyId: store.parentKeyId,
            sortOrder: store.sortOrder,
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
                sortOrder: parent.sortOrder,
                isActive: parent.isActive,
              }
              : null,
            keyValues: [],
          };
          await this.auditHelper.log({
            entityId: result.id,
            actionDesc: 'VIEW',
            sourceService: 'insurelogist-service',
            severity: 'INFO',
            fullAfterData: result,
            requestId: meta?.requestId,
            correlationId: meta?.correlationId,
            ipAddress: meta?.ipAddress,
            userAgent: meta?.userAgent,
          }).catch(err => this.logger.error({ action: 'AUDIT_LOG_FAILED', error: err.message }));
          return result
        } catch (error) {
          this.logger.error(
            { action: 'GET_KEY_VALUE_STORE_ERROR', storeId: id, error: error.message },
            'Failed to fetch key value store',
          );
          await this.auditHelper.log({
            actionDesc: 'VIEW',
            sourceService: 'insurelogist-service',
            severity: 'ERROR',
            metadata: { error: error.message, stack: error.stack },
            requestId: meta?.requestId,
            correlationId: meta?.correlationId,
            ipAddress: meta?.ipAddress,
            userAgent: meta?.userAgent,
          }).catch(err => this.logger.error({ action: 'AUDIT_LOG_FAILED', error: err.message }));
          throw error;
        }
      }
    
    
      async listKeyValueStoreAll(
    
        page: number,
        limit: number,
        filters: Record<string, any> = {},
        sortBy: string = 'createdAt',
        sortOrder: 'asc' | 'desc' = 'desc',
        searchTerm?: string,
        dropdown: boolean = false,
        parent?: boolean,
      ) {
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
          const relation = await this.repo.findFirst<CategoryRelation>(
            'categoryRelation',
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
              entityName: 'KeyValueStore',
              dropdown: true,
            });
    
            items = await this.repo.findAll('KeyValueStore', {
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
          const paginated = await this.repo.findAllPaginated<KeyValueStore>(
            'KeyValueStore',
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
            entityName: 'KeyValueStore',
            dropdown: true,
          });
    
          items = await this.repo.findAll('keyValueStore', {
            where,
            select,
            orderBy: { [sortBy]: sortOrder },
          });
          total = items.length;
        } else {
          //  Paginated normal mode
          const paginated = await this.repo.findAllPaginated<KeyValueStore>(
            'KeyValueStore',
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
      }
    
    
    
      async updateKeyValueStore(id: string, dto: UpdateKeyValueStoreDto, meta?: any) {
        try {
          const existing = await this.repo.findFirst<KeyValueStore>('keyValueStore', {
            id,
            isDeleted: false,
          });
    
          if (!existing) {
            this.logger.warn(
              { action: 'UPDATE_KEY_VALUE_STORE_NOT_FOUND', storeId: id },
              'Key value store not found for update'
            );
            return ResponseFactory.notFound(ResponseMessages.KEY_VALUE.NOT_FOUND);
          }
    
          if (
            (dto.keyName && dto.keyName !== existing.keyName) ||
            (dto.categoryId && dto.categoryId !== existing.categoryId)
          ) {
            const duplicate = await this.repo.findFirst<KeyValueStore>('keyValueStore', {
              keyName: dto.keyName ?? existing.keyName,
              categoryId: dto.categoryId ?? existing.categoryId,
              isDeleted: false,
            });
    
            if (duplicate) {
              this.logger.warn(
                {
                  action: 'UPDATE_KEY_VALUE_STORE_DUPLICATE',
                  keyName: dto.keyName,
                  categoryId: dto.categoryId,
                },
                'Duplicate key name found while updating key value store'
              );
    
              return ResponseFactory.conflict(ResponseMessages.KEY_VALUE.ALREADY_EXISTS);
            }
          }
          if (dto.parentKeyId) {
            const parentKey = await this.repo.findFirst<KeyValueStore>(
              'KeyValueStore',
              { id: dto.parentKeyId, isDeleted: false, isActive: true }
            );
    
            if (!parentKey) {
              this.logger.warn(
                { action: 'UPDATE_KEY_VALUE_STORE_PARENT_NOT_FOUND', parentKeyId: dto.parentKeyId },
                'Parent key not found or inactive during update'
              );
            }
            return ResponseFactory.notFound(
              `Parent key with ID ${dto.parentKeyId} does not exist or is inactive`
            );
          }
          if (dto.categoryId) {
            const category = await this.repo.findFirst('keyValueCategory', {
              id: dto.categoryId,
              isDeleted: false,
              isActive: true,
            });
    
            if (!category) {
              this.logger.warn(
                { action: 'UPDATE_KEY_VALUE_STORE_CATEGORY_NOT_FOUND', categoryId: dto.categoryId },
                'Category not found or inactive during update'
              );
              return ResponseFactory.notFound(`Category with ID ${dto.categoryId} does not exist or is inactive`);
            }
          }
          const updated = await this.repo.update<KeyValueStore, Partial<KeyValueStore>>(
            'keyValueStore',
            { id },
            {
              categoryId: dto.categoryId ?? existing.categoryId,
              keyName: dto.keyName ?? existing.keyName,
              parentKeyId: dto.parentKeyId ?? existing.parentKeyId,
              sortOrder: dto.sortOrder ?? existing.sortOrder,
              isActive: dto.isActive ?? existing.isActive,
              updatedAt: new Date(),
              updatedBy:meta?.createdBy
            }
          );
          this.logger.info(
            { action: 'UPDATE_KEY_VALUE_STORE_SUCCESS', storeId: updated.id },
            'Key value store updated successfully'
          );
          await this.auditHelper.log({
            entityId: updated.id,
            actionDesc: 'UPDATE',
            sourceService: 'insurelogist-service',
            severity: 'INFO',
            fullBeforeData: existing,
            fullAfterData: updated,
            requestId: meta?.requestId,
            correlationId: meta?.correlationId,
            ipAddress: meta?.ipAddress,
            userAgent: meta?.userAgent,
          }).catch(err => this.logger.error({ action: 'AUDIT_LOG_FAILED', error: err.message }));
    
          return updated;
        } catch (error) {
          this.logger.error(
            { action: 'UPDATE_KEY_VALUE_STORE_ERROR', storeId: id, error: error.message },
            'Error updating key value store'
          );
          await this.auditHelper.log({
            actionDesc: 'UPDATE',
            sourceService: 'insurelogist-service',
            severity: 'ERROR',
            metadata: { error: error.message, stack: error.stack },
            requestId: meta?.requestId,
            correlationId: meta?.correlationId,
            ipAddress: meta?.ipAddress,
            userAgent: meta?.userAgent,
          }).catch(err => this.logger.error({ action: 'AUDIT_LOG_FAILED', error: err.message }));
    
          throw error;
        }
      }
    
    
     async deleteKeyValueStore(ids: string[] | string, meta?: any) {
      try {
        
        const idArray = Array.isArray(ids)
          ? ids.filter(Boolean)
          : ids.split(',').map((id) => id.trim()).filter(Boolean);
    
        if (idArray.length === 0) {
          return ResponseFactory.badRequest("No valid IDs provided");
        }
    
        
        const existing = await this.repo.findAll<KeyValueStore>(
          'keyValueStore',
          {
            where: { id: { in: idArray }, isDeleted: false },
          }
        );
    
        const existingIds = existing.map((e) => e.id);
    
        // Not-found IDs
        const notFoundIds = idArray.filter((id) => !existingIds.includes(id));
        if (notFoundIds.length > 0) {
          return ResponseFactory.notFound(
            ` Key Value Store with IDs ${notFoundIds.join(', ')} not found or already deleted`
          );
        }
    
      
        const children = await this.repo.findAll<KeyValueStore>(
          'keyValueStore',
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
            `Cannot delete  Key Value Store(s) because they are parent of other keys: ${blockedParents.join(', ')}`
          );
        }
    
       
        await this.prisma.keyValueStore.updateMany({
          where: { id: { in: existingIds } },
          data: {
            isDeleted: true,
            deletedAt: new Date(),
            deletedBy: meta?.createdBy,
          },
        });
    
        this.logger.info(
          { action: 'DELETE_KEY_VALUE_STORE_SUCCESS', ids: existingIds },
          'Key Value Store(s) deleted successfully'
        );
    
       
        await this.auditHelper
          .log({
            entityId: existingIds.join(','),
            actionDesc: 'DELETE',
            sourceService: 'insurelogist-service',
            severity: 'INFO',
            metadata: { deletedIds: existingIds },
            requestId: meta?.requestId,
            correlationId: meta?.correlationId,
            ipAddress: meta?.ipAddress,
            userAgent: meta?.userAgent,
          })
          .catch((err) =>
            this.logger.error({
              action: 'AUDIT_LOG_FAILED',
              error: err.message,
            })
          );
    
        return ResponseFactory.success(
          existingIds,
          'Key Value Store(s) deleted successfully'
        );
      } catch (error) {
        this.logger.error(
          {
            action: 'DELETE_KEY_VALUE_STORE_ERROR',
            error: error.message,
            stack: error.stack,
          },
          'Error occurred while deleting  Key Value Store'
        );
    
        await this.auditHelper
          .log({
            actionDesc: 'DELETE',
            sourceService: 'insurelogist-service',
            severity: 'ERROR',
            metadata: { error: error.message, stack: error.stack },
            requestId: meta?.requestId,
            correlationId: meta?.correlationId,
            ipAddress: meta?.ipAddress,
            userAgent: meta?.userAgent,
          })
          .catch((err) =>
            this.logger.error({ action: 'AUDIT_LOG_FAILED', error: err.message })
          );
    
        throw error;
      }
    }
    
    
  
}
