import { RepositoryService } from '@app/shared/repositories/prisma.respository';
import { Inject, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma-service/prisma.service';
import { AuditPublisher } from '@app/shared/audit-log/audit-publisher';
import type { Logger } from 'pino';
import { CreateWorkflowBindingDto, UpdateWorkflowBindingDto } from './dto/workflow-binding.dto';
import { ResponseFactory } from '@app/shared';
import { ResponseMessages } from '@app/shared/utils/response-messages';
import { WorkflowBinding } from './interface/workflow-binding.interface';
import { buildQueryOptions } from '@app/shared/utils/query-utils';

@Injectable()
export class WorkflowBindingService {
  private readonly repo: RepositoryService;
  constructor(private readonly prisma: PrismaService,
    private readonly auditHelper: AuditPublisher,
    @Inject('LOGGER') private readonly logger: Logger,

  ) {
    this.repo = new RepositoryService(prisma);
  }

  async createWorkflowBinding(payload: { meta?: any } & CreateWorkflowBindingDto): Promise<any> {
    const { meta, ...dto } = payload;
    try {
      const workflowstepExists = await this.repo.findFirst('workflowStep', { id: dto.workflowStepId, isDeleted: false });
      if (!workflowstepExists) {
        this.logger.warn(`workflowStep not found for workflowStepId: ${dto.workflowStepId}`);

        return ResponseFactory.notFound(ResponseMessages.WORKFLOW_BINDING.WORKFLOW_STEP_NOT_FOUND);
      }

      const bindingTypeExists = await this.repo.findFirst('apiEngineKeyValueStore', {
        id: dto.bindingTypeId,
        isDeleted: false
      });

      if (!bindingTypeExists) {
        return ResponseFactory.notFound(ResponseMessages.WORKFLOW_BINDING.BINDING_TYPE_NOT_FOUND);
      }

      const environmentExists = await this.repo.findFirst('apiEngineKeyValueStore', {
        id: dto.environmentId,
        isDeleted: false
      });

      if (!environmentExists) {
        return ResponseFactory.notFound(ResponseMessages.WORKFLOW_BINDING.ENVIRONMENT_NOT_FOUND);
      }

      // const bindingExists = await this.repo.findFirst('apiEngineKeyValueStore', {
      //   id: dto.bindingId,
      //   isDeleted: false
      // });

      // if (!bindingExists) {
      //   return ResponseFactory.notFound(ResponseMessages.WORKFLOW_BINDING.BINDING_ID_NOT_FOUND);
      // }


      const workflowbindingExists = await this.repo.findFirst('workflowBinding', {
        workflowStepId: dto.workflowStepId,
        bindingTypeId: dto.bindingTypeId,
        bindingId: dto.bindingId,
        environmentId: dto.environmentId,
        isDeleted: false,
      });


      if (workflowbindingExists) {
        return ResponseFactory.conflict(ResponseMessages.WORKFLOW_BINDING.ALREADY_EXISTS);
      }


      const newWorkflowBinding = await this.repo.create<WorkflowBinding, Partial<WorkflowBinding>>(
        'workflowBinding',
        {
          workflowStepId: dto.workflowStepId,
          bindingTypeId: dto.bindingTypeId,
          bindingId: dto.bindingId,
          bindingConfig: dto.bindingConfig,
          environmentId: dto.environmentId,
          isActive: dto.isActive ?? true,
          createdBy: meta?.createdBy
        },
      );

      this.logger.info(`Workflow Binding created successfully: ${newWorkflowBinding.id}`);
      await this.auditHelper.log({
        entityId: newWorkflowBinding.id,
        actionDesc: 'CREATE',
        sourceService: 'api-engine-service',
        severity: 'INFO',
        fullBeforeData: null,
        fullAfterData: newWorkflowBinding,
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
      }).catch(err => console.error('Audit log failed', err));

      return newWorkflowBinding;
    } catch (error) {
      this.logger.error({ action: 'CREATE_WORKFLOW_BINDING_ERROR', error: error.message, stack: error.stack });

      await this.auditHelper.log({
        actionDesc: 'CREATE',
        sourceService: 'api-engine-service',
        severity: 'ERROR',
        fullBeforeData: null,
        fullAfterData: null,
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
      }).catch(err => console.error('Audit log failed', err));


      throw error;
    }
  }

  async getWorkflowBinding(id: string, meta?: any) {
    try {
      const workflowBinding = await this.repo.findFirst<WorkflowBinding>(
        'workflowBinding',
        { id, isDeleted: false },
        undefined,
        {
          workflowStep: true,
          bindingType: true,
          environment: true,
        }
      );

      if (!workflowBinding) {
        this.logger.warn(`WorkflowBinding not found for id: ${id}`);
        return ResponseFactory.notFound(ResponseMessages.API_OPERATION.NOT_FOUND);
      }


      // Audit Log
      await this.auditHelper.log({
        entityId: workflowBinding.id,
        actionDesc: 'VIEW',
        sourceService: 'api-engine-service',
        severity: 'INFO',
        fullBeforeData: null,
        fullAfterData: workflowBinding,
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
      });

      this.logger.info(`WorkflowBinding fetched successfully: ${workflowBinding.id}`);
      return workflowBinding;

    } catch (error) {

      this.logger.error({
        action: 'GET_WORKFLOW_BINDING_ERROR',
        error: error.message,
        stack: error.stack,
      });

      await this.auditHelper.log({
        actionDesc: 'VIEW',
        sourceService: 'api-engine-service',
        severity: 'ERROR',
        fullBeforeData: null,
        fullAfterData: null,
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
      });

      throw error;
    }
  }


  async updateWorkflowBinding(
    id: string,
    dto: UpdateWorkflowBindingDto,
    meta?: any,
  ) {
    try {

      const existing = await this.repo.findFirst<WorkflowBinding>(
        'workflowBinding',
        { id, isDeleted: false }
      );

      if (!existing) {
        this.logger.warn(`WorkflowBinding not found for id: ${id}`);
        return ResponseFactory.notFound(ResponseMessages.WORKFLOW_BINDING.NOT_FOUND);
      }

      if (dto.workflowStepId) {
        const workflowStepExists = await this.repo.findFirst('workflowStep', {
          id: dto.workflowStepId,
          isDeleted: false,
        });

        if (!workflowStepExists) {
          this.logger.warn(`workflowStep not found for workflowStepId: ${dto.workflowStepId}`);
          return ResponseFactory.notFound(ResponseMessages.WORKFLOW_BINDING.WORKFLOW_STEP_NOT_FOUND);
        }
      }
      if (dto.bindingTypeId) {
        const bindingTypeExists = await this.repo.findFirst('apiEngineKeyValueStore', {
          id: dto.bindingTypeId,
          isDeleted: false,
        });

        if (!bindingTypeExists) {
          return ResponseFactory.notFound(ResponseMessages.WORKFLOW_BINDING.BINDING_TYPE_NOT_FOUND);
        }
      }

      if (dto.environmentId) {
        const environmentExists = await this.repo.findFirst('apiEngineKeyValueStore', {
          id: dto.environmentId,
          isDeleted: false,
        });

        if (!environmentExists) {
          return ResponseFactory.notFound(ResponseMessages.WORKFLOW_BINDING.ENVIRONMENT_NOT_FOUND);
        }
      }
      if (dto.bindingId) {
        const models = ['formTemplate', 'apiOperation', 'insurerRegistry'];

        const results = await Promise.all(
          models.map((model) =>
            this.repo.findFirst(model, {
              id: dto.bindingId,
              isDeleted: false,
            })
          )
        );

        const bindingExists = results.find((r) => r !== null);

        if (!bindingExists) {
          return ResponseFactory.notFound(ResponseMessages.WORKFLOW_BINDING.BINDING_TARGET_NOT_FOUND);
        }
      }


      if (dto.workflowStepId || dto.bindingTypeId || dto.bindingId || dto.environmentId) {
        const workflowbindingExists = await this.repo.findFirst('workflowBinding', {
          workflowStepId: dto.workflowStepId ?? existing.workflowStepId,
          bindingTypeId: dto.bindingTypeId ?? existing.bindingTypeId,
          bindingId: dto.bindingId ?? existing.bindingId,
          environmentId: dto.environmentId ?? existing.environmentId,
          isDeleted: false,
          NOT: { id },
        });

        if (workflowbindingExists) {
          return ResponseFactory.conflict(ResponseMessages.WORKFLOW_BINDING.ALREADY_EXISTS);
        }
      }


      const updateData: any = {
        ...dto,
        updatedBy: meta?.updatedBy,
      };

      const updated = await this.repo.update<WorkflowBinding, Partial<WorkflowBinding>>(
        'workflowBinding',
        { id },
        updateData
      );

      this.logger.info(`WorkflowBinding updated successfully: ${id}`);

      await this.auditHelper
        .log({
          entityId: id,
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
        .catch((err) => console.error('Audit log failed', err));

      return updated;
    } catch (error) {
      this.logger.error({
        action: 'UPDATE_WORKFLOW_BINDING_ERROR',
        error: error.message,
        stack: error.stack,
      });

      await this.auditHelper.log({
        actionDesc: 'UPDATE',
        sourceService: 'api-engine-service',
        severity: 'ERROR',
        fullBeforeData: null,
        fullAfterData: null,
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
      });

      throw error;
    }
  }

  async deleteWorkflowBinding(ids: string[] | string, meta?: any) {
    try {
      let idArray: string[] = [];

      if (Array.isArray(ids)) {
        idArray = ids.filter(Boolean);
      } else if (typeof ids === 'string') {
        idArray = ids.split(',').map(id => id.trim()).filter(Boolean);
      }


      const existingWorkflowBinding = await this.repo.findAll<WorkflowBinding>('workflowBinding', {
        where: { id: { in: idArray }, isDeleted: false },
      });
      if (!existingWorkflowBinding.length) {
        return ResponseFactory.notFound(ResponseMessages.WORKFLOW_BINDING.NOT_FOUND);
      }

      const foundIds = existingWorkflowBinding.map(a => a.id);
      const notFoundIds = idArray.filter(id => !foundIds.includes(id));

      if (notFoundIds.length > 0) {
        this.logger.warn(
          { action: 'DELETE_WORKFLOW_BINDING_NOT_FOUND', notFoundIds },
          'Some Workflow Binding IDs not found or already deleted'
        );

        return ResponseFactory.notFound(
          `Workflow Binding with IDs ${notFoundIds.join(', ')} not found or already deleted.`
        );
      }

      await this.repo.updateMany(
        'workflowBinding',
        { id: { in: foundIds } },
        {
          isDeleted: true,
          deletedAt: new Date(),
          deletedBy: meta?.createdBy,
        }
      );


      await this.auditHelper.log({
        entityId: foundIds.join(','),
        actionDesc: 'DELETE',
        sourceService: 'api-engine-service',
        severity: 'INFO',
        fullAfterData: { deletedIds: foundIds },
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
      });

      this.logger.info(
        { action: 'DELETE_WORKFLOW_BINDING_SUCCESS', deletedIds: foundIds },
        `Deleted ${foundIds.length} Workflow Binding successfully`
      );

    } catch (error) {
      this.logger.error(
        { action: 'DELETE_WORKFLOW_BINDING_ERROR', ids, error: error.message, stack: error.stack },
        'Error occurred while deleting workflow binding'
      );

      await this.auditHelper.log({
        entityId: Array.isArray(ids) ? ids.join(',') : ids,
        actionDesc: 'DELETE',
        sourceService: 'api-engine-service',
        severity: 'ERROR',
        metadata: { error: error.message, stack: error.stack },
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
      }).catch(err =>
        this.logger.error({ action: 'AUDIT_LOG_FAILED', error: err.message })
      );

      throw error;
    }
  }

  async listWorkflowBinding(pagination: {
    page?: number;
    limit?: number;
    filters?: Record<string, any>;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
    searchTerm?: string;
    dropdown?: boolean;
  }) {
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
      entityName: 'workflowbinding',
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

    const query: any = {
      where,
      orderBy,
    };

    if (dropdown) {
      if (select && Object.keys(select).length > 0) {
        query.select = select;
      }
    } else {
      query.include = {
        workflowStep: true,
        bindingType: true,
        environment: true
      };
    }

    const disablePagination = !page || !limit || limit <= 0;
    if (!dropdown && !disablePagination) {
      query.take = take;
      query.skip = skip;
    }

    const [items, total] = await Promise.all([
      this.repo.findAll<any>('workflowBinding', query),
      this.repo.count<any>('workflowBinding', where),
    ]);

    return {
      items,
      total,
      page,
      totalPages: Math.ceil(total / (limit || 1)),
      limit,
    };
  }


}
