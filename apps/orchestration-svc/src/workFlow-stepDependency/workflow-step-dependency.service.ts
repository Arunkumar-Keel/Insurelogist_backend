import { Inject, Injectable } from '@nestjs/common';
import { RepositoryService } from '@app/shared/repositories/prisma.respository';
import { buildQueryOptions } from '@app/shared/utils/query-utils';
import { ResponseFactory } from '@app/shared';
import { WorkflowStepDependency, WorkflowStepDependencyWithRelations } from './interface/workFlow-stepDependency.interface'
import { WorkflowStep } from '../workflow-binding/interface/workflow-binding.interface';
import { AuditPublisher } from '@app/shared/audit-log/audit-publisher';
import type { Logger } from "pino";


@Injectable()
export class WorkflowStepDependencyService {

  constructor(
    private readonly repo: RepositoryService,
    private readonly auditHelper: AuditPublisher,
    @Inject("LOGGER") private readonly logger: Logger


  ) { }

  private WorkflowStepDependencyResponse(item) {
    return {
      id: item?.id,
      stepId: item?.stepId,
      dependsOnStepId: item?.dependsOnStepId,
      dependencyTypeId: item?.dependencyTypeId,
      conditionExpression: item?.conditionExpression,
      description: item?.description,
      isActive: item?.isActive,
      isDeleted: item?.isDeleted,
      createdBy: item?.createdBy,
      updatedBy: item?.updatedBy,
      deletedBy: item?.deletedBy,
      createdAt: item?.createdAt,
      updatedAt: item?.updatedAt,
      deletedAt: item?.deletedAt,
      step: item?.step ? {
        id: item?.step?.id,
        stepCode: item?.step?.stepCode,
        stepName: item?.step?.stepName,
        stepType: item?.step?.stepType,
        stepOrder: item?.step?.stepOrder,
        isOptional: item?.step?.isOptional,
      } : null,
      dependsOnStep: item?.dependsOnStep ? {
        id: item?.dependsOnStep?.id,
        stepCode: item?.dependsOnStep?.stepCode,
        stepName: item?.dependsOnStep?.stepName,
        stepType: item?.dependsOnStep?.stepType,
        stepOrder: item?.dependsOnStep?.stepOrder,
        isOptional: item?.dependsOnStep?.isOptional,
      } : null,
      dependencyType: item?.dependencyType,
    }
  }

  async createWorkflowStepDependency(data: any, meta?: any) {

    try {
      const workflowstepExists = await this.repo.findFirst<WorkflowStep>(
        'workflowStep',
        { id: data.stepId, isDeleted: false }
      );
      if (!workflowstepExists) {

        return ResponseFactory.notFound('workflow step not found');
      }
      const workflowdependsstepExists = await this.repo.findFirst<WorkflowStep>(
        'workflowStep',
        { id: data.dependsOnStepId, isDeleted: false }
      );
      if (!workflowdependsstepExists) {

        return ResponseFactory.notFound('workflow dependsonstep not found');
      }
      const dependencyType = await this.repo.findFirst<WorkflowStep>(
        'orchestKeyValueStore',
        { id: data.dependencyTypeId, isDeleted: false }
      );
      if (!dependencyType) {

        return ResponseFactory.notFound('workflow dependencyType not found');
      }
      const existingDependency = await this.repo.findFirst('workflowStepDependency', {
        stepId: data.stepId,
        dependsOnStepId: data.dependsOnStepId,
        dependencyTypeId: data.dependencyTypeId,
        isDeleted: false,
      });

      if (existingDependency) {
        return ResponseFactory.conflict('This dependency relationship already exists');
      }


      const workflowStepDependency = await this.repo.create('workflowStepDependency', {
        stepId: data.stepId,
        dependsOnStepId: data.dependsOnStepId,
        dependencyTypeId: data.dependencyTypeId,
        conditionExpression: data.conditionExpression || null,
        description: data.description || null,
        isActive: data.isActive ?? true,
        createdBy: data.createdBy || null,
      });
      await this.auditHelper
        .log({
          entityTypeId: 'workflowStepDependency',
          actionDesc: "CREATE",
          sourceService: 'orchestration-svc',
          severity: "INFO",
          deltaData: workflowStepDependency,
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: 'DOMAIN',
        })
        .catch((err) =>
          this.logger.error({ action: "AUDIT_LOG_FAILED", error: err.message })
        );
      return this.WorkflowStepDependencyResponse(workflowStepDependency);
    } catch (error) {
      console.error('Error in createWorkflowStepDependency:', error);
      await this.auditHelper
        .log({
          entityTypeId: 'workflowStepDependency',
          actionDesc: "CREATE",
          sourceService: 'orchestration-svc',
          severity: "ERROR",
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
          this.logger.error({ action: "AUDIT_LOG_FAILED", error: err.message })
        );
      throw error;
    }
  }


  async getWorkflowStepDependency(id: string, meta?: any) {
    try {
      const workflowStepDependency =
        await this.repo.findActiveById<WorkflowStepDependencyWithRelations>(
          'workflowStepDependency',
          id,
          undefined,
          {
            step: true,
            dependsOnStep: true,
            dependencyType: true,
          }
        );

      if (!workflowStepDependency) {
        throw ResponseFactory.notFound('Workflow step dependency not found');
      }

      if (
        workflowStepDependency.step?.isDeleted ||
        workflowStepDependency.dependsOnStep?.isDeleted ||
        workflowStepDependency.dependencyType?.isDeleted
      ) {
        return ResponseFactory.notFound('Workflow step dependency not found');
      }
      if (meta?.authorization) {
        await this.auditHelper.log({
          entityTypeId: 'workflowStepDependency',
          entityId: id,
          actionDesc: "VIEW",
          sourceService: 'orchestration-svc',
          severity: "INFO",
          deltaData: workflowStepDependency,
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: 'DOMAIN',
        })
          .catch((err) =>
            this.logger.error({ action: "AUDIT_LOG_FAILED", error: err.message })
          );
      }
      return this.WorkflowStepDependencyResponse(workflowStepDependency);
    } catch (error) {
      if (meta?.authorization) {
        await this.auditHelper.log({
          entityTypeId: 'workflowStepDependency',
          entityId: id,
          actionDesc: "VIEW",
          sourceService: 'orchestration-svc',
          severity: "ERROR",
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
            this.logger.error({ action: "AUDIT_LOG_FAILED", error: err.message })
          );
      }
      throw error

    }
  }


  async updateWorkflowStepDependency(id: string, dto: any, meta?: any) {
    try {
      const existing = await this.repo.findFirst<WorkflowStepDependency>(
        'workflowStepDependency',
        { id, isDeleted: false }
      );
      if (!existing) {
        return ResponseFactory.notFound('Workflow step dependency not found');
      }
      if (dto.stepId) {
        const stepExists = await this.repo.findFirst('workflowStep', {
          id: dto.stepId,
          isDeleted: false,
        });
        if (!stepExists) {
          return ResponseFactory.notFound('Workflow step not found');
        }
      }

      if (dto.dependsOnStepId) {
        const dependsOnExists = await this.repo.findFirst('workflowStep', {
          id: dto.dependsOnStepId,
          isDeleted: false,
        });
        if (!dependsOnExists) {
          return ResponseFactory.notFound('DependsOn step not found');
        }
      }

      if (dto.dependencyTypeId) {
        const dependencyTypeExists = await this.repo.findFirst('orchestKeyValueStore', {
          id: dto.dependencyTypeId,
          isDeleted: false,
        });
        if (!dependencyTypeExists) {
          return ResponseFactory.notFound('Dependency type not found');
        }
      }
      if (dto.stepId || dto.dependsOnStepId || dto.dependencyTypeId) {
        const duplicate = await this.repo.findFirst('workflowStepDependency', {
          stepId: dto.stepId ?? existing.stepId,
          dependsOnStepId: dto.dependsOnStepId ?? existing.dependsOnStepId,
          dependencyTypeId: dto.dependencyTypeId ?? existing.dependencyTypeId,
          isDeleted: false,
          NOT: { id },
        });
        if (duplicate) {
          return ResponseFactory.conflict('This dependency relationship already exists');
        }
      }
      const updateData: any = {
        ...(dto.stepId !== undefined && { stepId: dto.stepId }),
        ...(dto.dependsOnStepId !== undefined && { dependsOnStepId: dto.dependsOnStepId }),
        ...(dto.dependencyTypeId !== undefined && { dependencyTypeId: dto.dependencyTypeId }),
        ...(dto.conditionExpression !== undefined && { conditionExpression: dto.conditionExpression }),
        ...(dto.description !== undefined && { description: dto.description }),
        ...(dto.isActive !== undefined && { isActive: dto.isActive }),
        ...(dto.updated_by !== undefined && { updatedBy: dto.updated_by }),
      };

      const updated = await this.repo.update('workflowStepDependency', { id }, updateData);
      await this.auditHelper
        .log({
          entityTypeId: 'workflowStepDependency',
          entityId: id,
          actionDesc: "UPDATE",
          sourceService: 'orchestration-svc',
          severity: "INFO",
          fullAfterData: updateData,
          fullBeforeData: existing,
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: 'DOMAIN',
        })
        .catch((err) =>
          this.logger.error({ action: "AUDIT_LOG_FAILED", error: err.message })
        );
      return this.WorkflowStepDependencyResponse(updated);
    } catch (error) {
      await this.auditHelper
        .log({
          entityTypeId: 'workflowStepDependency',
          entityId: id,
          actionDesc: "UPDATE",
          sourceService: 'orchestration-svc',
          severity: "ERROR",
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
          this.logger.error({ action: "AUDIT_LOG_FAILED", error: err.message })
        );
    }
  }

  async listWorkflowStepDependencies(payload: any) {
    try {
      const {
        page = 1,
        limit = 10,
        filters = {},
        sortBy = 'createdAt',
        sortOrder = 'asc',
        searchTerm,
        dropdown = false,
      } = payload;

      const filterMapping: any = { isDeleted: false };

      if (filters.stepId) filterMapping.stepId = filters.stepId;
      if (filters.dependsOnStepId) filterMapping.dependsOnStepId = filters.dependsOnStepId;
      if (filters.dependencyTypeId) filterMapping.dependencyTypeId = filters.dependencyTypeId;
      if (filters.isActive !== undefined) {
        filterMapping.isActive = filters.isActive === true || filters.isActive === 'true';
      }

      const { where, orderBy, take, skip, select } = buildQueryOptions({
        entityName: 'workflowStepDependency',
        filters: filterMapping,
        searchTerm,
        sortBy,
        sortOrder,
        page,
        limit,
        dropdown,
        deletedField: 'isDeleted',
      });

      const finalWhere = {
        ...where,
        step: { isDeleted: false },
        dependsOnStep: { isDeleted: false },
        dependencyType: { isDeleted: false },
      };

      const query: any = {
        where: finalWhere,
        orderBy,
        ...(take !== undefined && { take }),
        ...(skip !== undefined && { skip }),
      };


      if (dropdown) {
        query.select = select;
      } else {
        query.include = {
          step: true,
          dependsOnStep: true,
          dependencyType: true,
        };
      }

      const [deps, total] = await this.repo.runInTransaction(async () => [
        await this.repo.findAll('workflowStepDependency', query),
        await this.repo.count('workflowStepDependency', finalWhere),
      ]);
      return {
        items: deps?.map(item => this.WorkflowStepDependencyResponse(item)) ?? [],
        total,
        page,
        limit,
        totalPages: limit && limit > 0 ? Math.ceil(total / limit) : 1,
      };
    } catch (error) {
      this.logger.error(
        {
          action: "LIST_WORKFLOW_STEP_DEPENDENCY_ERROR",
          error: error.message,
          stack: error.stack,
        },
        "Error occurred while listing workflow step dependency"
      );

      throw error;
    }
  }


  async deleteWorkflowStepDependencies(ids: string[], meta?: any) {
    try {
      if (!ids?.length) {
        throw ResponseFactory.badRequest('At least one ID is required for deletion');
      }

      const existing: any = await this.repo.findAll('workflowStepDependency', {
        where: { id: { in: ids }, isDeleted: false },
      });

      const foundIds = existing.map(dep => dep.id);
      const notFoundIds = ids.filter(id => !foundIds.includes(id));

      await Promise.all(
        foundIds.map(id =>
          this.repo.update('workflowStepDependency', { id }, {
            isDeleted: true,
            deletedBy: meta?.createdBy,
            deletedAt: new Date(),
          })
        )
      );
      await this.auditHelper
        .log({
          entityTypeId: 'workflowStepDependency',
          entityId: foundIds.join(","),
          actionDesc: "DELETE",
          sourceService: 'orchestration-svc',
          severity: "INFO",
          deltaData: { deletedIds: foundIds },
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: 'DOMAIN',
        })
        .catch((err) =>
          this.logger.error({ action: "AUDIT_LOG_FAILED", error: err.message })
        );
      return {
        success: notFoundIds.length === 0,
        deleted_count: foundIds.length,
        failed_ids: notFoundIds,
      };
    } catch (error) {
      await this.auditHelper
        .log({
          entityTypeId: 'workflowStepDependency',
          entityId: Array.isArray(ids) ? ids.join(",") : ids,
          actionDesc: "DELETE",
          sourceService: 'orchestration-svc',
          severity: "ERROR",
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
          this.logger.error({ action: "AUDIT_LOG_FAILED", error: err.message })
        );
      throw error
    }
  }









}
