import { RepositoryService } from '@app/shared/repositories/prisma.respository';
import { Inject, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma-service/prisma.service';
import { CreateSchemaDependencyDto, UpdateSchemaDependencyDto } from './dto/schema-dependency.dto';
import { ResponseFactory } from '@app/shared';
import { ResponseMessages } from '@app/shared/utils/response-messages';
import { buildQueryOptions } from '@app/shared/utils/query-utils';
import type { Logger } from 'pino';
import { AuditPublisher } from '@app/shared/audit-log/audit-publisher';

@Injectable()
export class SchemaDependencyService {

  constructor(private readonly prisma: PrismaService,
    private readonly auditHelper: AuditPublisher,
    private readonly repo: RepositoryService,
    @Inject('LOGGER') private readonly logger: Logger,


  ) { }

  private SchemaDependencyResponse(item) {
    return {
      id: item?.id,
      schemaId: item?.schemaId,
      dependsOnSchemaId: item?.dependsOnSchemaId,
      dependencyTypeId: item?.dependencyTypeId,
      versionConstraint: item?.versionConstraint,
      isRequired: item?.isRequired,
      isActive: item?.isActive,
      schema: item?.schema ? {
        id: item?.schema?.id,
        name: item?.schema?.name,
      } : null,
      dependsOnSchema: item?.dependsOnSchema ? {
        id: item?.dependsOnSchema?.id,
        name: item?.dependsOnSchema?.name,
      } : null,
      dependencyType: item?.dependencyType ? {
        id: item?.dependencyType?.id,
        keyName: item?.dependencyType?.keyName
      } : null,
    }
  }

  async createSchemaDependency(payload: { meta?: any } & CreateSchemaDependencyDto): Promise<any> {
    const { meta, ...dto } = payload;
    try {
      const [schema, dependency, dependencyType] = await Promise.all([
        this.repo.findFirst('schema', { id: dto.schemaId, isDeleted: false }),
        this.repo.findFirst('schema', { id: dto.dependsOnSchemaId, isDeleted: false }),
        this.repo.findFirst('apiEngineKeyValueStore', { id: dto.dependencyTypeId, isDeleted: false }),

      ]);

      if (!schema || !dependency) {
        this.logger.warn(
          { dto },
          'Schema or dependent schema not found',
        );
        return ResponseFactory.notFound(ResponseMessages.SCHEMA.NOT_FOUND);
      }
      if (!dependencyType) {
        return ResponseFactory.notFound(ResponseMessages.SCHEMA.DEPENDENT_TYPE_FOUND);
      }
      const existingDependency = await this.repo.findFirst('schemaDependency', {
        schemaId: dto.schemaId,
        dependsOnSchemaId: dto.dependsOnSchemaId,
        dependencyTypeId: dto.dependencyTypeId,
        versionConstraint: dto.versionConstraint,

      }) as any;


      if (existingDependency) {
        this.logger.info(
          { id: existingDependency.id },
          'Schema dependency already exists',
        );
        return existingDependency;
      }
      const [schemaExists, dependsOnSchemaExists] = await Promise.all([
        this.repo.findFirst('schema', { id: dto.schemaId, isDeleted: false }),
        dto.dependsOnSchemaId
          ? this.repo.findFirst('schema', { id: dto.dependsOnSchemaId, isDeleted: false })
          : Promise.resolve(true),
      ]);

      if (!schemaExists) {
        throw new Error(`Schema with ID ${dto.schemaId} not found`);
      }

      if (dto.dependsOnSchemaId && !dependsOnSchemaExists) {
        throw new Error(`Dependent schema with ID ${dto.dependsOnSchemaId} not found`);
      }



      const newDependency = await this.repo.create('schemaDependency', {
        schemaId: dto.schemaId,
        dependsOnSchemaId: dto.dependsOnSchemaId ?? null,
        dependencyTypeId: dto.dependencyTypeId,
        isRequired: dto.isRequired ?? true,
        versionConstraint: dto.versionConstraint,
        isActive: dto.isActive ?? true,

      }) as any;

      this.logger.info(
        { id: newDependency.id },
        'Schema dependency created successfully',
      );
      await this.auditHelper.log({
        entityTypeId: 'schemaDependency',
        entityId: newDependency.id,
        actionDesc: 'CREATE',
        sourceService: 'api-engine-svc',
        severity: 'INFO',
        deltaData: newDependency,
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
        performedByName: meta?.username,
        performedBy: meta?.createdBy,
        eventCategory: 'DOMAIN',
      }).catch(err => console.error('Audit log failed', err));

      return this.SchemaDependencyResponse(newDependency);
    } catch (error) {
      this.logger.error({ action: 'CREATE_SCHEMA_DEPENDENCY_ERROR', error: error.message, stack: error.stack });

      await this.auditHelper.log({
        entityTypeId: 'schemaDependency',
        actionDesc: 'CREATE',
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


      throw error;
    }
  }

  async getSchemaDependency(id: string, meta?: any) {
    try {
      const dependency = await this.repo.findActiveById<any>(
        'schemaDependency',
        id,
        undefined,
        { schema: true, dependsOnSchema: true, dependencyType: true }
      );

      if (!dependency) {
        this.logger.warn(
          { schemaDependencyId: id },
          'Schema dependency not found',
        );
        return ResponseFactory.notFound(ResponseMessages.SCHEMA.NOT_FOUND);
      }
      if (
        dependency.schema?.isDeleted ||
        dependency.dependsOnSchema?.isDeleted ||
        dependency.dependencyType?.isDeleted

      ) {
        this.logger.warn(
          { schemaDependencyId: id },
          'Schema dependency contains deleted references',
        );

        return ResponseFactory.notFound(ResponseMessages.SCHEMA.NOT_FOUND);

      }
      this.logger.info(
        { schemaDependencyId: id },
        'Schema dependency fetched successfully',
      );
      if (meta?.authorization) {

        await this.auditHelper.log({
          entityTypeId: 'schemaDependency',
          entityId: dependency.id,
          actionDesc: 'VIEW',
          sourceService: 'api-engine-svc',
          severity: 'INFO',
          fullBeforeData: null,
          deltaData: dependency,
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: 'DOMAIN',
        }).catch(err => console.error('Audit log failed', err));
      } this.logger.info(`Schema Dependency fetched successfully: ${dependency.id}`);
      return this.SchemaDependencyResponse(dependency);

    } catch (error) {
      this.logger.error({ action: 'GET_API_ENDPOINT_ERROR', error: error.message, stack: error.stack });
      if (meta?.authorization) {

        await this.auditHelper.log({
          entityTypeId: 'schemaDependency',
          entityId: id,
          actionDesc: 'VIEW',
          sourceService: 'api-engine-svc',
          severity: 'ERROR',
          fullBeforeData: null,
          fullAfterData: null,
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          metadata: { error: error.message, stack: error.stack },
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: 'DOMAIN',
        }).catch(err => console.error('Audit log failed', err));
      }
      throw error;
    }
  }

  async updateSchemaDependency(
    id: string,
    dto: Partial<UpdateSchemaDependencyDto>,
    meta?: any
  ): Promise<any> {
    try {

      const existing = await this.repo.findFirst<any>('schemaDependency', {
        id,
        isDeleted: false,
      });

      if (!existing) {
        this.logger.warn(
          { schemaDependencyId: id },
          'Schema dependency not found',
        );
        return ResponseFactory.notFound(ResponseMessages.SCHEMA.NOT_FOUND);
      }

      if (dto.schemaId) {
        const schema = await this.repo.findFirst('schema', {
          id: dto.schemaId,
          isDeleted: false,
        });
        if (!schema) {
          this.logger.warn(
            { schemaId: dto.schemaId },
            'Invalid schemaId while updating schema dependency',
          );
          return ResponseFactory.notFound(
            ResponseMessages.SCHEMA.NOT_FOUND
          );
        }
      }
      if (dto.dependencyTypeId) {
        const dependencyType = await this.repo.findFirst('apiEngineKeyValueStore', {
          id: dto.dependencyTypeId,
          isDeleted: false,
        });

        if (!dependencyType) {
          this.logger.warn(
            { dependencyTypeId: dto.dependencyTypeId },
            'Invalid dependencyTypeId while updating schema dependency',
          );
          return ResponseFactory.notFound(
            ResponseMessages.SCHEMA.DEPENDENT_TYPE_FOUND
          );
        }
      }

      if (dto.dependsOnSchemaId) {
        const dependsSchema = await this.repo.findFirst('schema', {
          id: dto.dependsOnSchemaId,
          isDeleted: false,
        });
        if (!dependsSchema) {
          this.logger.warn(
            { dependsOnSchemaId: dto.dependsOnSchemaId },
            'Invalid dependsOnSchemaId while updating schema dependency',
          );
          return ResponseFactory.notFound(
            ResponseMessages.SCHEMA.DEPENDENT_FOUND
          );
        }
      }

      const updated = await this.repo.update<any, Partial<UpdateSchemaDependencyDto>>(
        'schemaDependency',
        { id },
        {
          schemaId: dto.schemaId ?? existing.schemaId,
          dependsOnSchemaId: dto.dependsOnSchemaId ?? existing.dependsOnSchemaId,
          dependencyTypeId: dto.dependencyTypeId ?? existing.dependencyType,
          versionConstraint: dto.versionConstraint ?? existing.versionConstraint,
          isRequired: dto.isRequired ?? existing.isRequired,
          isActive: dto.isActive ?? existing.isActive,
          updatedAt: new Date(),
        }
      );
      this.logger.info(
        { schemaDependencyId: id },
        'Schema dependency updated successfully',
      );
      await this.auditHelper.log({
        entityTypeId: 'schemaDependency',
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
      }).catch(err => this.logger.error('Audit log failed', err));

      return this.SchemaDependencyResponse(updated);
    } catch (error) {
      this.logger.error(
        {
          action: 'UPDATE_SCHEMA_DEPENDENCY_ERROR',
          schemaDependencyId: id,
          error: error.message,
          stack: error.stack,
        },
        'Error updating schema dependency',
      );
      await this.auditHelper.log({
        entityTypeId: 'schemaDependency',
        actionDesc: 'UPDATE',
        sourceService: 'api-engine-svc',
        severity: 'ERROR',
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
        metadata: { error: error.message, stack: error.stack },
        performedByName: meta?.username,
        performedBy: meta?.createdBy,
        eventCategory: 'DOMAIN',
      }).catch(err => this.logger.error('Audit log failed', err));

      throw error;
    }
  }

  async deleteSchemaDependency(ids: string[] | string, meta?: any) {
    try {
      const idArray = Array.isArray(ids)
        ? ids.filter(Boolean)
        : ids.split(',').map(id => id.trim()).filter(Boolean);

      const existing = await this.repo.findAll<any>('schemaDependency', {
        where: { id: { in: idArray }, isDeleted: false },
      });

      const foundIds = existing.map(field => field.id);
      const notFoundIds = idArray.filter(id => !foundIds.includes(id));

      if (notFoundIds.length > 0) {
        this.logger.warn(
          { action: 'DELETE_SCHEMA_DEPENDENCY_NOT_FOUND', notFoundIds },
          'Some Schema Dependency IDs not found or already deleted'
        );
        return ResponseFactory.notFound(
          `Schema Dependency with IDs ${notFoundIds.join(', ')} not found or already deleted.`,
        );
      }

      await Promise.all(
        foundIds.map(id =>
          this.repo.update('schemaDependency', { id }, { isDeleted: true, deletedAt: new Date() }),
        ),
      );
      await this.auditHelper.log({
        entityTypeId: 'schemaDependency',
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
      });

      this.logger.info(
        { action: 'DELETE_SCHEMA_DEPENDENCY_SUCCESS', deletedIds: foundIds },
        `Deleted ${foundIds.length} Schema Dependency successfully`
      );


    } catch (error) {
      this.logger.error(
        { action: 'DELETE_SCHEMA_DEPENDENCY_ERROR', ids, error: error.message, stack: error.stack },
        'Error occurred while deleting Schema Dependency'
      );
      await this.auditHelper.log({
        entityTypeId: 'schemaDependency',
        entityId: Array.isArray(ids) ? ids.join(',') : ids,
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
      }).catch(err =>
        this.logger.error({ action: 'AUDIT_LOG_FAILED', error: err.message })
      );

      throw error;
    }
  }

  async listSchemaDependency(pagination: {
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
        entityName: 'schemaDependency',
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
        dependsOnSchema: { isDeleted: false },
        dependencyType: { isDeleted: false },

      };
      const query: any = {
        where: finalWhere,
        orderBy,
      };


      if (dropdown && select && Object.keys(select).length > 0) {
        query.select = select;
      } else {
        query.include = {
          schema: true,
          dependsOnSchema: true,
          dependencyType: true,
        };
      }


      const disablePagination = !page || !limit || limit <= 0;

      if (!dropdown && !disablePagination) {
        query.take = take;
        query.skip = skip;
      }

      const [items, total] = await Promise.all([
        this.repo.findAll<any>('schemaDependency', query),
        this.repo.count<any>('schemaDependency', finalWhere),
      ]);

      return {
        items: (items || []).map(item => this.SchemaDependencyResponse(item)),
        total,
        page,
        totalPages: Math.ceil(total / (limit || 1)),
        limit,
      };
    } catch (error) {
      this.logger.error(
        {
          action: "LIST_SCHEMADEPENDENCY_ERROR",
          error: error.message,
          stack: error.stack,

        },
        "Error occurred while listing schema dependency"
      );

      throw error;
    }
  }



}
