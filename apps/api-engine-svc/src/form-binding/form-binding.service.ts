import { Inject, Injectable } from '@nestjs/common';
import { buildQueryOptions } from '@app/shared/utils/query-utils';
import { RepositoryService } from '@app/shared/repositories/prisma.respository';
import { ResponseFactory } from '@app/shared';
import { AuditPublisher } from '@app/shared/audit-log/audit-publisher';
import type { Logger } from 'pino';
import { PrismaService } from '../prisma-service/prisma.service';
import { CreateFormBindingDto, Environment, UpdateFormBindingDto } from '../dtos/form-binding.dto';
import { FormBinding } from '../interface/form-binding.interface';

@Injectable()
export class FormBindingService {
  private readonly repo: RepositoryService;

  constructor(
    private readonly prisma: PrismaService,
    private readonly auditHelper: AuditPublisher,
    @Inject('LOGGER') private readonly logger: Logger,
  ) {
    this.repo = new RepositoryService(prisma);
  }

  async createFormBinding(payload: { meta?: any } & CreateFormBindingDto) {
    const { meta, ...dto } = payload;
    try {
      // Validate template exists
      const template = await this.prisma.formTemplate.findFirst({
        where: { id: dto.templateId, isDeleted: false },
      });

      if (!template) {
        this.logger.warn(
          { action: 'CREATE_FORM_BINDING_TEMPLATE_NOT_FOUND', templateId: dto.templateId },
          'Form template not found'
        );
        return ResponseFactory.notFound('Form template not found');
      }

      // Validate insurer registry exists
      const insurerRegistry = await this.prisma.insurerRegistry.findFirst({
        where: { id: dto.iRegistryId, isDeleted: false },
      });

      if (!insurerRegistry) {
        this.logger.warn(
          { action: 'CREATE_FORM_BINDING_REGISTRY_NOT_FOUND', iRegistryId: dto.iRegistryId },
          'Insurer registry not found'
        );
        return ResponseFactory.notFound('Insurer registry not found');
      }

      // Check for duplicate
      const existing = await this.prisma.formBinding.findFirst({
        where: {
          templateId: dto.templateId,
          bindingKey: dto.bindingKey,
          iRegistryId: dto.iRegistryId,
          environment: dto.environment,
          isDeleted: false,
        },
      });

      if (existing) {
        this.logger.warn(
          { action: 'CREATE_FORM_BINDING_DUPLICATE', bindingKey: dto.bindingKey },
          'Form binding already exists'
        );
        return ResponseFactory.conflict('Form binding with this combination already exists');
      }

      const newFormBinding = await this.prisma.formBinding.create({
        data: {
          templateId: dto.templateId,
          workflowStepId: dto.workflowStepId,
          iRegistryId: dto.iRegistryId,
          environment: dto.environment,
          bindingKey: dto.bindingKey,
          isActive: dto.isActive ?? true,
          createdBy: dto.createdBy || 'system',
        },
        include: {
          formTemplate: true,
          insurerRegistry: true,
        },
      });

      this.logger.info(
        { action: 'CREATE_FORM_BINDING_SUCCESS', id: newFormBinding.id },
        'Form binding created successfully'
      );

      await this.auditHelper
        .log({
          entityId: newFormBinding.id,
          actionDesc: 'CREATE',
          sourceService: 'api-engine-service',
          severity: 'INFO',
          fullAfterData: newFormBinding,
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
        })
        .catch((err) =>
          this.logger.error({ action: 'AUDIT_LOG_FAILED', error: err.message })
        );

      return ResponseFactory.created(newFormBinding, 'Form binding created successfully');
    } catch (error) {
      this.logger.error(
        {
          action: 'CREATE_FORM_BINDING_ERROR',
          bindingKey: dto.bindingKey,
          error: error.message,
          stack: error.stack,
        },
        'Error creating form binding'
      );

      await this.auditHelper
        .log({
          actionDesc: 'CREATE',
          sourceService: 'api-engine-service',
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

  async getFormBinding(id: string, meta?: any) {
    try {
      if (!id) {
        return ResponseFactory.badRequest('Form binding ID is required');
      }

      const formBinding = await this.repo.findFirst<FormBinding>('formBinding', {
        id,
        isDeleted: false,
      });

      if (!formBinding) {
        this.logger.warn(
          {
            action: 'GET_FORM_BINDING_NOT_FOUND',
            formBindingId: id,
          },
          'Form binding not found'
        );

        return ResponseFactory.notFound('Form binding not found');
      }

      // Fetch related data
      const enriched = await this.prisma.formBinding.findUnique({
        where: { id },
        include: {
          formTemplate: true,
          insurerRegistry: true,
        },
      });

      this.logger.info(
        {
          action: 'GET_FORM_BINDING_SUCCESS',
          formBindingId: enriched?.id,
        },
        'Fetched form binding successfully'
      );

      await this.auditHelper
        .log({
          entityId: enriched?.id,
          actionDesc: 'VIEW',
          sourceService: 'api-engine-service',
          severity: 'INFO',
          fullAfterData: enriched,
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
        })
        .catch((err) =>
          this.logger.error({ action: 'AUDIT_LOG_FAILED', error: err.message })
        );

      return ResponseFactory.success(enriched, 'Form binding retrieved successfully');
    } catch (error) {
      this.logger.error(
        {
          action: 'GET_FORM_BINDING_ERROR',
          formBindingId: id,
          error: error.message,
          stack: error.stack,
        },
        'Error fetching form binding'
      );

      await this.auditHelper
        .log({
          actionDesc: 'VIEW',
          sourceService: 'api-engine-service',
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

  async listFormBinding(
    page: number = 1,
    limit: number = 10,
    filters: {
      isActive?: boolean;
      isDeleted?: boolean;
      templateId?: string;
      workflowStepId?: string;
      iRegistryId?: string;
      environment?: Environment;
      bindingKey?: string;
      createdBy?: string;
      updatedBy?: string;
    } = {},
    sortBy: string = 'createdAt',
    sortOrder: 'asc' | 'desc' = 'desc',
    searchTerm?: string,
    dropdown: boolean = false
  ) {
    try {
      const enforcedFilters = {
        ...filters,
        isDeleted: false,
      };

      const { where, orderBy, take, skip, select } = buildQueryOptions({
        entityName: 'formBinding',
        filters: enforcedFilters,
        sortBy,
        sortOrder,
        searchTerm,
        page,
        limit,
        dropdown,
        deletedField: 'isDeleted',
      });

      let items: any[] = [];
      let total = 0;

      if (dropdown && select) {
        items = await this.prisma.formBinding.findMany({
          where,
          select,
          orderBy,
        });
        total = items.length;
      } else {
        items = await this.prisma.formBinding.findMany({
          where,
          orderBy,
          take,
          skip,
          include: {
            formTemplate: {
              select: {
                id: true,
                name: true,
                version: true,
              },
            }
          },
        });
        total = await this.repo.count('formBinding', where);
      }

      const result = {
        items,
        totalItems: total,
        currentPage: dropdown ? 0 : page,
        totalPages: dropdown ? 0 : Math.ceil(total / limit),
      };

      return ResponseFactory.success(result, 'Form bindings retrieved successfully');
    } catch (error) {
      this.logger.error(
        {
          action: 'LIST_FORM_BINDING_ERROR',
          error: error.message,
          stack: error.stack,
        },
        'Error listing form bindings'
      );

      throw error;
    }
  }

  async updateFormBinding(id: string, dto: UpdateFormBindingDto, meta?: any) {
    try {
      if (!id) {
        return ResponseFactory.badRequest('Form binding ID is required');
      }

      const existing = await this.repo.findFirst<FormBinding>('formBinding', {
        id,
        isDeleted: false,
      });

      if (!existing) {
        this.logger.warn(
          {
            action: 'UPDATE_FORM_BINDING_NOT_FOUND',
            formBindingId: id,
          },
          'Form binding not found for update'
        );

        return ResponseFactory.notFound('Form binding not found');
      }

      // Validate template if being updated
      if (dto.templateId) {
        const template = await this.prisma.formTemplate.findFirst({
          where: { id: dto.templateId, isDeleted: false },
        });
        if (!template) {
          return ResponseFactory.notFound('Form template not found');
        }
      }

      // Validate insurer registry if being updated
      if (dto.iRegistryId) {
        const insurerRegistry = await this.prisma.insurerRegistry.findFirst({
          where: { id: dto.iRegistryId, isDeleted: false },
        });
        if (!insurerRegistry) {
          return ResponseFactory.notFound('Insurer registry not found');
        }
      }

      // Check for duplicate
      if (dto.templateId || dto.bindingKey || dto.iRegistryId || dto.environment) {
        const templateIdToCheck = dto.templateId ?? existing.templateId;
        const bindingKeyToCheck = dto.bindingKey ?? existing.bindingKey;
        const iRegistryIdToCheck = dto.iRegistryId ?? existing.iRegistryId;
        const environmentToCheck = dto.environment ?? existing.environment;

        const duplicate = await this.prisma.formBinding.findFirst({
          where: {
            templateId: templateIdToCheck,
            bindingKey: bindingKeyToCheck,
            iRegistryId: iRegistryIdToCheck,
            environment: environmentToCheck,
            isDeleted: false,
            NOT: { id },
          },
        });

        if (duplicate) {
          this.logger.warn(
            {
              action: 'UPDATE_FORM_BINDING_DUPLICATE',
              formBindingId: id,
              duplicateBindingKey: bindingKeyToCheck,
            },
            'Duplicate form binding detected'
          );

          return ResponseFactory.conflict('Form binding with this combination already exists');
        }
      }

      const updated = await this.prisma.formBinding.update({
        where: { id },
        data: {
          templateId: dto.templateId ?? existing.templateId,
          workflowStepId: dto.workflowStepId ?? existing.workflowStepId,
          iRegistryId: dto.iRegistryId ?? existing.iRegistryId,
          environment: dto.environment ?? existing.environment,
          bindingKey: dto.bindingKey ?? existing.bindingKey,
          isActive: dto.isActive ?? existing.isActive,
          updatedBy: dto.updatedBy || 'system',
          updatedAt: new Date(),
        },
        include: {
          formTemplate: true,
          insurerRegistry: true,
        },
      });

      this.logger.info(
        {
          action: 'UPDATE_FORM_BINDING_SUCCESS',
          formBindingId: id,
          updatedFields: dto,
        },
        'Form binding updated successfully'
      );

      await this.auditHelper
        .log({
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
        })
        .catch((err) =>
          this.logger.error({ action: 'AUDIT_LOG_FAILED', error: err.message })
        );

      return ResponseFactory.success(updated, 'Form binding updated successfully');
    } catch (error) {
      this.logger.error(
        {
          action: 'UPDATE_FORM_BINDING_ERROR',
          formBindingId: id,
          error: error.message,
          stack: error.stack,
        },
        'Error updating form binding'
      );

      await this.auditHelper
        .log({
          actionDesc: 'UPDATE',
          sourceService: 'api-engine-service',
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

  async deleteFormBinding(ids: string[] | string, meta?: any) {
    try {
      const idArray = Array.isArray(ids) ? ids : [ids];

      if (!idArray.length) {
        return ResponseFactory.badRequest('At least one ID is required for deletion');
      }

      const existing = await this.repo.findAll<FormBinding>('formBinding', {
        where: {
          id: { in: idArray },
          isDeleted: false,
        },
      });

      if (!existing.length) {
        return ResponseFactory.notFound('No active form bindings found for the given IDs');
      }

      const foundIds = existing.map((binding) => binding.id);
      const notFoundIds = idArray.filter((id) => !foundIds.includes(id));

      if (notFoundIds.length > 0) {
        this.logger.warn(
          {
            action: 'DELETE_FORM_BINDING_PARTIAL_NOT_FOUND',
            notFoundIds,
          },
          `Some form bindings not found: ${notFoundIds.join(', ')}`
        );

        return ResponseFactory.notFound(
          `Form bindings with IDs ${notFoundIds.join(', ')} not found or already deleted`
        );
      }

      await this.repo.updateMany(
        'formBinding',
        { id: { in: foundIds } },
        {
          isDeleted: true,
          deletedAt: new Date(),
          updatedAt: new Date(),
        }
      );

      this.logger.info(
        {
          action: 'DELETE_FORM_BINDING_SUCCESS',
          deletedIds: foundIds,
        },
        'Form binding(s) soft deleted successfully'
      );

      await this.auditHelper
        .log({
          entityId: foundIds.join(','),
          actionDesc: 'DELETE',
          sourceService: 'api-engine-service',
          severity: 'INFO',
          metadata: { deletedIds: foundIds },
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
        })
        .catch((err) =>
          this.logger.error({ action: 'AUDIT_LOG_FAILED', error: err.message })
        );

      return ResponseFactory.success(
        { deletedIds: foundIds, deletedCount: foundIds.length },
        'Form binding(s) deleted successfully'
      );
    } catch (error) {
      this.logger.error(
        {
          action: 'DELETE_FORM_BINDING_ERROR',
          error: error.message,
          stack: error.stack,
        },
        'Error deleting form bindings'
      );

      await this.auditHelper
        .log({
          actionDesc: 'DELETE',
          sourceService: 'api-engine-service',
          severity: 'ERROR',
          metadata: { error: error.message },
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

  async restoreFormBinding(ids: string[] | string, meta?: any) {
    try {
      const idArray = Array.isArray(ids) ? ids : [ids];

      if (!idArray.length) {
        return ResponseFactory.badRequest('At least one ID is required for restoration');
      }

      const existing = await this.repo.findAll<FormBinding>('formBinding', {
        where: {
          id: { in: idArray },
          isDeleted: true,
        },
      });

      if (!existing.length) {
        return ResponseFactory.notFound('No deleted form bindings found for the given IDs');
      }

      const foundIds = existing.map((binding) => binding.id);
      const notFoundIds = idArray.filter((id) => !foundIds.includes(id));

      if (notFoundIds.length > 0) {
        this.logger.warn(
          {
            action: 'RESTORE_FORM_BINDING_PARTIAL_NOT_FOUND',
            notFoundIds,
          },
          `Some form bindings not found: ${notFoundIds.join(', ')}`
        );

        return ResponseFactory.notFound(
          `Form bindings with IDs ${notFoundIds.join(', ')} not found or not deleted`
        );
      }

      await this.repo.updateMany(
        'formBinding',
        { id: { in: foundIds } },
        {
          isDeleted: false,
          deletedAt: null,
          updatedAt: new Date(),
        }
      );

      this.logger.info(
        {
          action: 'RESTORE_FORM_BINDING_SUCCESS',
          restoredIds: foundIds,
        },
        'Form binding(s) restored successfully'
      );

      await this.auditHelper
        .log({
          entityId: foundIds.join(','),
          actionDesc: 'RESTORE',
          sourceService: 'api-engine-service',
          severity: 'INFO',
          metadata: { restoredIds: foundIds },
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
        })
        .catch((err) =>
          this.logger.error({ action: 'AUDIT_LOG_FAILED', error: err.message })
        );

      return ResponseFactory.success(
        { restoredIds: foundIds, restoredCount: foundIds.length },
        'Form binding(s) restored successfully'
      );
    } catch (error) {
      this.logger.error(
        {
          action: 'RESTORE_FORM_BINDING_ERROR',
          error: error.message,
          stack: error.stack,
        },
        'Error restoring form bindings'
      );

      await this.auditHelper
        .log({
          actionDesc: 'RESTORE',
          sourceService: 'api-engine-service',
          severity: 'ERROR',
          metadata: { error: error.message },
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
