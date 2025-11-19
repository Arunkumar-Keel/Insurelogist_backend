import { Inject, Injectable } from '@nestjs/common';
import { buildQueryOptions } from '@app/shared/utils/query-utils';
import { RepositoryService } from '@app/shared/repositories/prisma.respository';
import { ResponseFactory } from '@app/shared';
import { AuditPublisher } from '@app/shared/audit-log/audit-publisher';
import type { Logger } from 'pino';
import { PrismaService } from '../prisma-service/prisma.service';
import { FormUiSchema } from '../interface/form-ui-schema.interface';
import { CreateFormUiSchemaDto, UpdateFormUiSchemaDto } from '../dtos/form-ui-schema.dto';

@Injectable()
export class FormUiSchemaService {
  private readonly repo: RepositoryService;
  
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditHelper: AuditPublisher,
    @Inject('LOGGER') private readonly logger: Logger,
  ) {
    this.repo = new RepositoryService(prisma);
  }

  async createFormUiSchema(payload: { meta?: any } & CreateFormUiSchemaDto) {
    const { meta, ...dto } = payload;
    try {
      // Validate blueprint exists
      const blueprint = await this.prisma.formBlueprint.findFirst({
        where: { id: dto.blueprintId, isDeleted: false },
      });

      if (!blueprint) {
        this.logger.warn(
          { action: 'CREATE_FORM_UI_SCHEMA_BLUEPRINT_NOT_FOUND', blueprintId: dto.blueprintId },
          'Form blueprint not found'
        );
        return ResponseFactory.notFound('Form blueprint not found');
      }

      // Check for duplicate
      const existing = await this.prisma.formUiSchema.findFirst({
        where: {
          blueprintId: dto.blueprintId,
          version: dto.version,
          isDeleted: false,
        },
      });

      if (existing) {
        this.logger.warn(
          { action: 'CREATE_FORM_UI_SCHEMA_DUPLICATE', version: dto.version },
          'Form UI schema already exists'
        );
        return ResponseFactory.conflict('Form UI schema with this version already exists for this blueprint');
      }

      const newFormUiSchema = await this.prisma.formUiSchema.create({
        data: {
          blueprintId: dto.blueprintId,
          version: dto.version,
          uiSchema: dto.uiSchema,
          isActive: dto.isActive ?? true,
          createdBy: 'user001',
        },
      });

      this.logger.info(
        { action: 'CREATE_FORM_UI_SCHEMA_SUCCESS', id: newFormUiSchema.id },
        'Form UI schema created successfully'
      );

      await this.auditHelper.log({
        entityId: newFormUiSchema.id,
        actionDesc: 'CREATE',
        sourceService: 'api-engine-service',
        severity: 'INFO',
        fullAfterData: newFormUiSchema,
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
      }).catch(err => this.logger.error({ action: 'AUDIT_LOG_FAILED', error: err.message }));

      return this.enrichWithBlueprintVersion(newFormUiSchema);
    } catch (error) {
      this.logger.error(
        {
          action: 'CREATE_FORM_UI_SCHEMA_ERROR',
          version: dto.version,
          error: error.message,
          stack: error.stack,
        },
        'Error creating form UI schema'
      );

      await this.auditHelper.log({
        actionDesc: 'CREATE',
        sourceService: 'api-engine-service',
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

  async getFormUiSchema(id: string, meta?: any) {
    try {
      const formUiSchema = await this.repo.findFirst<FormUiSchema>(
        'formUiSchema',
        { id, isDeleted: false }
      );

      if (!formUiSchema) {
        this.logger.warn({
          action: 'GET_FORM_UI_SCHEMA_NOT_FOUND',
          formUiSchemaId: id,
        }, 'Form UI schema not found');

        return ResponseFactory.notFound('Form UI schema not found');
      }

      this.logger.info({
        action: 'GET_FORM_UI_SCHEMA_SUCCESS',
        formUiSchemaId: formUiSchema.id,
      }, 'Fetched form UI schema successfully');

      await this.auditHelper.log({
        entityId: formUiSchema.id,
        actionDesc: 'VIEW',
        sourceService: 'api-engine-service',
        severity: 'INFO',
        fullAfterData: formUiSchema,
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
      }).catch(err => this.logger.error({ action: 'AUDIT_LOG_FAILED', error: err.message }));

      return this.enrichWithBlueprintVersion(formUiSchema);
    } catch (error) {
      this.logger.error({
        action: 'GET_FORM_UI_SCHEMA_ERROR',
        formUiSchemaId: id,
        error: error.message,
        stack: error.stack,
      }, 'Error fetching form UI schema');

      await this.auditHelper.log({
        actionDesc: 'VIEW',
        sourceService: 'api-engine-service',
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

  async listFormUiSchema(
    page: number = 1,
    limit: number = 10,
    filters: {
      isActive?: boolean;
      isDeleted?: boolean;
      blueprintId?: string;
      version?: string;
      createdBy?: string;
      updatedBy?: string;
    } = {},
    sortBy: string = 'createdAt',
    sortOrder: 'asc' | 'desc' = 'desc',
    searchTerm?: string,
    dropdown: boolean = false
  ) {
    const enforcedFilters = {
      ...filters,
      isDeleted: false,
    };

    const { where, orderBy, take, skip, select } = buildQueryOptions({
      entityName: 'formUiSchema',
      filters: enforcedFilters,
      sortBy,
      sortOrder,
      searchTerm,
      page,
      limit,
      dropdown,
      deletedField: 'isDeleted',
    });

    let items: FormUiSchema[] = [];
    let total = 0;

    if (dropdown && select) {
      items = await this.repo.findAll<FormUiSchema>('formUiSchema', {
        where,
        select,
        orderBy,
      });
      total = items.length;
    } else {
      items = await this.repo.findAll<FormUiSchema>('formUiSchema', {
        where,
        orderBy,
        take,
        skip,
      });
      total = await this.repo.count('formUiSchema', where);
    }

    const enrichedItems = await Promise.all(
      items.map(item => this.enrichWithBlueprintVersion(item))
    );

    return {
      items: enrichedItems,
      totalItems: total,
      currentPage: dropdown ? 0 : page,
      totalPages: dropdown ? 0 : Math.ceil(total / limit),
    };
  }

  async updateFormUiSchema(id: string, dto: UpdateFormUiSchemaDto, meta?: any) {
    try {
      const existing = await this.repo.findFirst<FormUiSchema>(
        'formUiSchema',
        { id, isDeleted: false }
      );

      if (!existing) {
        this.logger.warn({
          action: 'UPDATE_FORM_UI_SCHEMA_NOT_FOUND',
          formUiSchemaId: id,
        }, 'Form UI schema not found for update');

        return ResponseFactory.notFound('Form UI schema not found');
      }

      // Validate blueprint if being updated
      if (dto.blueprintId) {
        const blueprint = await this.prisma.formBlueprint.findFirst({
          where: { id: dto.blueprintId, isDeleted: false },
        });
        if (!blueprint) {
          return ResponseFactory.notFound('Form blueprint not found');
        }
      }

      // Check for duplicate
      if (dto.version || dto.blueprintId) {
        const versionToCheck = dto.version ?? existing.version;
        const blueprintIdToCheck = dto.blueprintId ?? existing.blueprintId;

        const duplicate = await this.prisma.formUiSchema.findFirst({
          where: {
            blueprintId: blueprintIdToCheck,
            version: versionToCheck,
            isDeleted: false,
            NOT: { id },
          },
        });

        if (duplicate) {
          this.logger.warn({
            action: 'UPDATE_FORM_UI_SCHEMA_DUPLICATE',
            formUiSchemaId: id,
            duplicateVersion: versionToCheck,
          }, 'Duplicate form UI schema detected');

          return ResponseFactory.conflict('Form UI schema with this version already exists for this blueprint');
        }
      }

      const updated = await this.repo.update<FormUiSchema, Partial<FormUiSchema>>(
        'formUiSchema',
        { id },
        {
          blueprintId: dto.blueprintId ?? existing.blueprintId,
          version: dto.version ?? existing.version,
          uiSchema: dto.uiSchema ?? existing.uiSchema,
          isActive: dto.isActive ?? existing.isActive,
          updatedBy: 'user002',
          updatedAt: new Date(),
        }
      );

      this.logger.info({
        action: 'UPDATE_FORM_UI_SCHEMA_SUCCESS',
        formUiSchemaId: id,
        updatedFields: dto,
      }, 'Form UI schema updated successfully');

      await this.auditHelper.log({
        entityId: updated.id,
        actionDesc: 'UPDATE',
        sourceService: 'api-engine-service',
        severity: 'INFO',
        fullBeforeData: existing,
        fullAfterData: updated,
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
      }).catch(err => this.logger.error({ action: 'AUDIT_LOG_FAILED', error: err.message }));

      return this.enrichWithBlueprintVersion(updated);
    } catch (error) {
      this.logger.error({
        action: 'UPDATE_FORM_UI_SCHEMA_ERROR',
        formUiSchemaId: id,
        error: error.message,
        stack: error.stack,
      }, 'Error updating form UI schema');

      await this.auditHelper.log({
        actionDesc: 'UPDATE',
        sourceService: 'api-engine-service',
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

  async deleteFormUiSchema(ids: string[] | string, meta?: any) {
    try {
      const idArray = Array.isArray(ids) ? ids : [ids];

      const existing = await this.repo.findAll<FormUiSchema>(
        'formUiSchema',
        {
          where: {
            id: { in: idArray },
            isDeleted: false,
          },
        }
      );

      if (!existing.length) {
        return ResponseFactory.notFound('No active form UI schemas found for the given IDs.');
      }

      const foundIds = existing.map(schema => schema.id);
      const notFoundIds = idArray.filter(id => !foundIds.includes(id));

      if (notFoundIds.length > 0) {
        this.logger.warn({
          action: 'DELETE_FORM_UI_SCHEMA_PARTIAL_NOT_FOUND',
          notFoundIds,
        }, `Some form UI schemas not found: ${notFoundIds.join(', ')}`);

        return ResponseFactory.notFound(
          `Form UI schemas with IDs ${notFoundIds.join(', ')} not found or already deleted`
        );
      }

      await this.repo.updateMany(
        'formUiSchema',
        { id: { in: foundIds } },
        {
          isDeleted: true,
          updatedAt: new Date(),
        }
      );

      this.logger.info({
        action: 'DELETE_FORM_UI_SCHEMA_SUCCESS',
        deletedIds: foundIds,
      }, 'Form UI schema(s) soft deleted successfully');

      await this.auditHelper.log({
        entityId: foundIds.join(','),
        actionDesc: 'DELETE',
        sourceService: 'api-engine-service',
        severity: 'INFO',
        metadata: { deletedIds: foundIds },
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
      }).catch(err => this.logger.error({ action: 'AUDIT_LOG_FAILED', error: err.message }));
    } catch (error) {
      await this.auditHelper.log({
        actionDesc: 'DELETE',
        sourceService: 'api-engine-service',
        severity: 'ERROR',
        metadata: { error: error.message },
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
      }).catch(err => this.logger.error({ action: 'AUDIT_LOG_FAILED', error: err.message }));

      throw error;
    }
  }

  private async enrichWithBlueprintVersion(formUiSchema: FormUiSchema): Promise<any> {
    try {
      const blueprint = await this.prisma.formBlueprint.findFirst({
        where: { id: formUiSchema.blueprintId, isDeleted: false },
      });

      return {
        ...formUiSchema,
        blueprintVersion: blueprint?.version || null,
      };
    } catch (error) {
      this.logger.warn(
        { action: 'ENRICH_BLUEPRINT_VERSION_FAILED', error: error.message },
        'Failed to fetch blueprint version'
      );
      
      return {
        ...formUiSchema,
        blueprintVersion: null,
      };
    }
  }
}

