import { RepositoryService } from '@app/shared/repositories/prisma.respository';
import { Inject, Injectable } from '@nestjs/common';
import { CreateSchemaBindingDto, UpdateSchemaBindingDto } from './dto/schema-binding.dto';
import { ResponseFactory } from '@app/shared';
import { ResponseMessages } from '@app/shared/utils/response-messages';
import type { Logger } from 'pino';
import { AuditPublisher } from '@app/shared/audit-log/audit-publisher';
import { SchemaBinding } from './interface/schema-binding.interface';
import { buildQueryOptions } from '@app/shared/utils/query-utils';

@Injectable()
export class SchemaBindingService {
  constructor(
    private readonly auditHelper: AuditPublisher,
    private readonly repo: RepositoryService,

    @Inject('LOGGER') private readonly logger: Logger,

  ) { }
  private SchemaBindingResponse(item) {
    return {
      id: item?.id,
      schemaId: item?.schemaId,
      schema: item?.schema ? {
        id: item?.schema?.id,
        name: item?.schema?.name
      } : null,
      bindingContextId: item?.bindingContextId,
      bindingTargetId: item?.bindingTargetId,
      bindingTargetTypeId: item?.bindingTargetTypeId,
      apiEngineKeyValueStoreId: item?.apiEngineKeyValueStoreId,
      apiCategory: item?.apiCategory ? {
        id: item?.apiCategory?.id,
        keyName: item?.apiCategory?.keyName,
      } : null,
      environmentId: item?.environmentId,
      versionPinned: item?.versionPinned,
      isActive: item?.isActive,
      createdBy: item?.createdBy,
      createdAt: item?.createdAt,
      updatedAt: item?.updatedAt,
      bindingContext: item?.bindingContext ? {
        id: item?.bindingContext?.id,
        keyName: item?.bindingContext?.keyName,
      } : null,
      bindingTargetType: item?.bindingTargetType ? {
        id: item?.bindingTargetType?.id,
        keyName: item?.bindingTargetType?.keyName,
      } : null,
      environment: item?.environment ? {
        id: item?.environment?.id,
        keyName: item?.environment?.keyName,
      } : null,
    }
  }
  async createSchemaBinding(payload: { meta?: any } & CreateSchemaBindingDto): Promise<any> {
    const { meta, ...dto } = payload;

    try {
      const schemaExists = await this.repo.findFirst('schema', { id: dto.schemaId, isDeleted: false });
      if (!schemaExists) {
        this.logger.warn(`Schema not found for schemaId: ${dto.schemaId}`);

        return ResponseFactory.notFound(ResponseMessages.SCHEMA.NOT_FOUND);
      }
      const contextExists = await this.repo.findFirst('apiEngineKeyValueStore', {
        id: dto.bindingContextId,
        isDeleted: false,
      });
      if (!contextExists) {
        this.logger.warn(`Invalid bindingContextId: ${dto.bindingContextId}`);
        return ResponseFactory.notFound(ResponseMessages.SCHEMA_BINDING.BINDING_CONTEXT_NOT_FOUND);
      }

      const targetTypeExists = await this.repo.findFirst('apiEngineKeyValueStore', {
        id: dto.bindingTargetTypeId,
        isDeleted: false,
      });
      if (!targetTypeExists) {
        this.logger.warn(`Invalid bindingTargetTypeId: ${dto.bindingTargetTypeId}`);
        return ResponseFactory.notFound(ResponseMessages.SCHEMA_BINDING.BINDING_TARGET_TYPE_NOT_FOUND);
      }

      const envExists = await this.repo.findFirst('apiEngineKeyValueStore', {
        id: dto.environmentId,
        isDeleted: false,
      });
      if (!envExists) {
        this.logger.warn(`Invalid environmentId: ${dto.environmentId}`);
        return ResponseFactory.notFound(ResponseMessages.SCHEMA_BINDING.ENVIRONMENT_NOT_FOUND);
      }

      if (dto.apiEngineKeyValueStoreId) {
        const kvExists = await this.repo.findFirst('apiEngineKeyValueStore', {
          id: dto.apiEngineKeyValueStoreId,
          isDeleted: false,
        });
        if (!kvExists) {
          this.logger.warn(`Invalid apiEngineKeyValueStoreId: ${dto.apiEngineKeyValueStoreId}`);
          return ResponseFactory.notFound('Invalid apiEngineKeyValueStoreId provided');
        }

        const existingBinding = await this.repo.findFirst('schemaBinding', {
          schemaId: dto.schemaId,
          bindingContextId: dto.bindingContextId,
          bindingTargetId: dto.bindingTargetId,
          environmentId: dto.environmentId,
          isDeleted: false,

        });

        if (existingBinding) {
          this.logger.warn(
            `Duplicate SchemaBinding detected for schemaId: ${dto.schemaId}, targetId: ${dto.bindingTargetId}, context: ${dto.bindingContextId}, env: ${dto.environmentId}`
          );
          return ResponseFactory.conflict(
            ResponseMessages.SCHEMA_BINDING.DUPLICATE
          );
        }
      }

      const newSchemaBinding = await this.repo.create<SchemaBinding, Partial<SchemaBinding>>(
        'schemaBinding',
        {
          schemaId: dto.schemaId,
          bindingContextId: dto.bindingContextId,
          bindingTargetId: dto.bindingTargetId,
          bindingTargetTypeId: dto.bindingTargetTypeId,
          environmentId: dto.environmentId,
          versionPinned: dto.versionPinned,
          apiEngineKeyValueStoreId: dto.apiEngineKeyValueStoreId,
          isActive: dto.isActive ?? true,
          createdBy: meta?.createdBy
        },
      );

      this.logger.info(`SchemaBinding created successfully: ${newSchemaBinding.id}`);
      await this.auditHelper.log({
        entityTypeId: 'schemaBinding',
        entityId: newSchemaBinding.id,
        actionDesc: 'CREATE',
        sourceService: 'api-engine-svc',
        severity: 'INFO',
        fullBeforeData: null,
        deltaData: newSchemaBinding,
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
        performedByName: meta?.username,
        performedBy: meta?.createdBy,
        eventCategory: 'DOMAIN',
      }).catch(err => console.error('Audit log failed', err));

      return this.SchemaBindingResponse(newSchemaBinding);
    } catch (error) {
      this.logger.error({ action: 'CREATE_SCHEMA_BINDING_ERROR', error: error.message, stack: error.stack });

      await this.auditHelper.log({
        entityTypeId: 'schemaBinding',
        actionDesc: 'CREATE',
        sourceService: 'api-engine-svc',
        severity: 'ERROR',
        metadata: { error: error.message, stack: error.stack },
        fullBeforeData: null,
        fullAfterData: null,
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
        performedByName: meta?.username,
        performedBy: meta?.createdBy,
        eventCategory: 'DOMAIN',
      }).catch(err => console.error('Audit log failed', err));


      throw error;
    }
  }

  async getSchemaBinding(id: string, meta?: any) {
    try {

      const field = await this.repo.findActiveById<any>('schemaBinding',
        id,
        undefined,
        {
          schema: true,
          bindingContext: true,
          bindingTargetType: true,
          environment: true
        }
      );
      if (!field) {
        this.logger.warn(
          { action: 'GET_SCHEMA_BINDING_NOT_FOUND', id },
          'Schema binding not found'
        );
        return ResponseFactory.notFound(ResponseMessages.SCHEMA.NOT_FOUND);
      }


      if (
        field.apiCategory?.isDeleted ||
        field.schema?.isDeleted ||
        field.bindingContext?.isDeleted ||
        field.bindingTargetType?.isDeleted ||
        field.environment?.isDeleted
      ) {
        return ResponseFactory.notFound(ResponseMessages.SCHEMA.NOT_FOUND);
      }
      this.logger.info(
        { action: 'GET_SCHEMA_BINDING_SUCCESS', id, },
        'Schema binding details fetched successfully'
      );
      if (meta?.authorization) {
        await this.auditHelper.log({
          entityTypeId: 'schemaBinding',
          entityId: id,
          actionDesc: 'VIEW',
          sourceService: 'api-engine-svc',
          severity: 'INFO',
          fullBeforeData: null,
          deltaData: field,
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: 'DOMAIN',
        }).catch(err => this.logger.error({ action: 'AUDIT_LOG_FAILED', error: err.message }));
      }
      return this.SchemaBindingResponse(field);
    } catch (error) {
      this.logger.error(
        { action: 'GET_SCHEMA_BINDING_ERROR', id, error: error.message, stack: error.stack },
        'Error while fetching binding'
      );
      if (meta?.authorization) {
        await this.auditHelper.log({
          entityTypeId: 'schemaBinding',
          entityId: id,
          actionDesc: 'GET',
          sourceService: 'api-engine-svc',
          severity: 'ERROR',
          fullBeforeData: null,
          fullAfterData: null,
          requestId: meta?.requestId,
          metadata: { error: error.message, stack: error.stack },
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: 'DOMAIN',
        }).catch(err => console.error('Audit log failed', err));
      }
      throw error;
    }
  }

  async updateSchemaBinding(id: string, dto: UpdateSchemaBindingDto, meta?: any) {

    try {
      const existing = await this.repo.findFirst('schemaBinding', { id, isDeleted: false });
      if (!existing) {
        this.logger.warn(`SchemaBinding not found for id: ${id}`);
        return ResponseFactory.notFound(ResponseMessages.SCHEMA_BINDING.NOT_FOUND);
      }
      if (dto.schemaId) {
        const schemaExists = await this.repo.findFirst('schema', {
          id: dto.schemaId,
          isDeleted: false,
        });
        if (!schemaExists) {
          this.logger.warn(`Invalid schemaId: ${dto.schemaId}`);
          return ResponseFactory.notFound(ResponseMessages.SCHEMA.NOT_FOUND);
        }
      }
      if (dto.bindingContextId) {
        const contextExists = await this.repo.findFirst('apiEngineKeyValueStore', {
          id: dto.bindingContextId,
          isDeleted: false,
        });

        if (!contextExists) {
          this.logger.warn(`Invalid bindingContextId: ${dto.bindingContextId}`);
          return ResponseFactory.notFound(
            ResponseMessages.SCHEMA_BINDING.BINDING_CONTEXT_NOT_FOUND
          );
        }
      }

      if (dto.bindingTargetTypeId) {
        const targetTypeExists = await this.repo.findFirst(
          'apiEngineKeyValueStore',
          {
            id: dto.bindingTargetTypeId,
            isDeleted: false,
          }
        );

        if (!targetTypeExists) {
          this.logger.warn(
            `Invalid bindingTargetTypeId: ${dto.bindingTargetTypeId}`
          );
          return ResponseFactory.notFound(
            ResponseMessages.SCHEMA_BINDING.BINDING_TARGET_TYPE_NOT_FOUND
          );
        }
      }

      if (dto.environmentId) {
        const envExists = await this.repo.findFirst('apiEngineKeyValueStore', {
          id: dto.environmentId,
          isDeleted: false,
        });

        if (!envExists) {
          this.logger.warn(`Invalid environmentId: ${dto.environmentId}`);
          return ResponseFactory.notFound(
            ResponseMessages.SCHEMA_BINDING.ENVIRONMENT_NOT_FOUND
          );
        }
      }

      if (dto.apiEngineKeyValueStoreId) {
        const kvExists = await this.repo.findFirst('apiEngineKeyValueStore', {
          id: dto.apiEngineKeyValueStoreId,
          isDeleted: false,
        });
        if (!kvExists) {
          this.logger.warn(`Invalid apiEngineKeyValueStoreId: ${dto.apiEngineKeyValueStoreId}`);
          return ResponseFactory.notFound(ResponseMessages.KEY_VALUE.NOT_FOUND);
        }
      }
      if (
        dto.schemaId &&
        dto.bindingContextId &&
        dto.bindingTargetId &&
        dto.environmentId
      ) {
        const duplicate = await this.repo.findFirst('schemaBinding', {
          id: { not: id },
          schemaId: dto.schemaId,
          bindingContextId: dto.bindingContextId,
          bindingTargetId: dto.bindingTargetId,
          environmentId: dto.environmentId,
          isDeleted: false,
        });

        if (duplicate) {
          this.logger.warn(
            `Duplicate SchemaBinding found for schemaId: ${dto.schemaId}, targetId: ${dto.bindingTargetId}, context: ${dto.bindingContextId}, env: ${dto.environmentId}`
          );
          return ResponseFactory.conflict(
            ResponseMessages.SCHEMA_BINDING.DUPLICATE
          );
        }
      }

      const updated = await this.repo.update<SchemaBinding, Partial<SchemaBinding>>(
        'schemaBinding',
        { id },
        {
          ...dto,
          updatedBy: meta?.updatedBy,
        }
      );

      this.logger.info(`SchemaBinding updated successfully: ${id}`);

      await this.auditHelper
        .log({
          entityTypeId: 'schemaBinding',
          entityId: id,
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
        })
        .catch(err => this.logger.error('Audit log failed', err));

      return this.SchemaBindingResponse(updated);
    } catch (error) {
      this.logger.error(
        { action: 'UPDATE_SCHEMA_BINDING_ERROR', error: error.message, stack: error.stack },
        'Error while updating SchemaBinding'
      );

      await this.auditHelper
        .log({
          entityTypeId: 'schemaBinding',
          entityId: id,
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
        })
        .catch(err => this.logger.error('Audit log failed', err));

      throw error;
    }
  }

  async deleteSchemaBinding(ids: string[] | string, meta?: any) {
    try {
      const idArray = Array.isArray(ids)
        ? ids.filter(Boolean)
        : ids.split(',').map(id => id.trim()).filter(Boolean);

      if (idArray.length === 0) {
        return ResponseFactory.validationError([
          { code: 'INVALID_ARGUMENT', message: 'No valid IDs provided for deletion' },
        ]);
      }

      const existing = await this.repo.findAll<SchemaBinding>('schemaBinding', {
        where: { id: { in: idArray }, isDeleted: false },
      });

      const foundIds = existing.map(d => d.id);
      const notFoundIds = idArray.filter(id => !foundIds.includes(id));

      if (notFoundIds.length > 0) {
        this.logger.warn({ action: 'DELETE_BINDING_NOT_FOUND', notFoundIds });
        return ResponseFactory.notFound(
          `Schema Binding with IDs ${notFoundIds.join(', ')} not found or already deleted`
        );
      }

      await Promise.all(
        foundIds.map(id =>
          this.repo.update<SchemaBinding, Partial<SchemaBinding>>(
            'schemaBinding',
            { id },
            { isDeleted: true, deletedAt: new Date() }
          )
        )
      );
      this.logger.info({ action: 'DELETE_SCHEMA_BINDING_SUCCESS', deletedIds: foundIds });

      this.auditHelper.log({
        entityTypeId: 'schemaBinding',
        entityId: foundIds.join(','),
        actionDesc: 'DELETE',
        sourceService: 'api-engine-svc',
        severity: 'INFO',
        requestId: meta?.requestId,
        deltaData: { deletedIds: foundIds },
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
        performedByName: meta?.username,
        performedBy: meta?.createdBy,
        eventCategory: 'DOMAIN',
      }).catch(err => console.error('Audit log failed', err));

    } catch (error) {
      this.logger.error({ action: 'DELETE_SCHEMA_BINDING_ERROR', error: error.message, stack: error.stack });

      await this.auditHelper.log({
        entityTypeId: 'schemaBinding',
        actionDesc: 'DELETE',
        sourceService: 'api-engine-svc',
        severity: 'ERROR',
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
        performedByName: meta?.username,
        performedBy: meta?.createdBy,
        eventCategory: 'DOMAIN',
        metadata: { error: error.message, stack: error.stack },

      }).catch(err => console.error('Audit log failed', err));

      throw error;
    }

  }

  async listSchemaBinding(pagination: {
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
      const { where, orderBy, take, skip, select } = buildQueryOptions({
        entityName: 'schemabinding',
        filters,
        searchTerm,
        sortBy,
        sortOrder,
        page,
        limit,
        dropdown,
        deletedField: 'isDeleted',
      });

      where.isDeleted = false;
      const finalWhere = {
        ...where,
        schema: { isDeleted: false },
        environment: { isDeleted: false },
        bindingContext: { isDeleted: false },
        bindingTargetType: { isDeleted: false },

      };
      const query: any = {
        where: finalWhere,
        orderBy,
        ...(take !== undefined && { take }),
        ...(skip !== undefined && { skip }),
      }; if (select && Object.keys(select).length > 0) query.select = select;
      else query.include = { schema: true, environment: true, bindingContext: true, bindingTargetType: true };

      const disablePagination = !page || !limit || limit <= 0;
      if (!dropdown && !disablePagination) {
        query.take = take;
        query.skip = skip;
      }


      const [items, total] = await Promise.all([
        this.repo.findAll<any>('schemaBinding', query),
        this.repo.count<any>('schemaBinding', finalWhere),
      ]);


      return {
        items: items.map(item => this.SchemaBindingResponse(item)),
        total,
        page,
        totalPages: Math.ceil(total / (limit || 1)),
        limit,
      };
    } catch (error) {
      this.logger.error(
        {
          action: "LIST_SCHEMA_BINDING_ERROR",
          error: error.message,
          stack: error.stack,

        },
        "Error occurred while listing schema binding"
      );

      throw error;
    }
  }




}
