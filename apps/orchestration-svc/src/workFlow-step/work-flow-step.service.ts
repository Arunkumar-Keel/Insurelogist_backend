import { Inject, Injectable } from "@nestjs/common";
import { RepositoryService } from "@app/shared/repositories/prisma.respository";
import { buildQueryOptions } from "@app/shared/utils/query-utils";
import { ResponseFactory } from "@app/shared";
import { DynamicGrpcValidationService } from "@app/shared/grpc/validation/dynamic-grpc-validation.service";
import { safe } from "@app/shared/utils/safe-execute";
import { AuditPublisher } from "@app/shared/audit-log/audit-publisher";
import type { Logger } from "pino";

@Injectable()
export class WorkflowStepService {

  constructor(
    private readonly repo: RepositoryService,
    private readonly auditHelper: AuditPublisher,
    private readonly grpcValidator: DynamicGrpcValidationService,
    @Inject("LOGGER") private readonly logger: Logger

  ) { }

  private WorkflowStepResponse(item) {
    if (!item) return null;
    return {
      id: item?.id,
      workflowDictionaryId: item?.workflowDictionaryId,
      stepCode: item?.stepCode,
      stepName: item?.stepName,
      stepTypeId: item?.stepTypeId,
      stepOrder: item?.stepOrder,
      isParallel: item?.isParallel,
      isOptional: item?.isOptional,
      config: item?.config,
      schemaId: item?.schemaId,
      isActive: item?.isActive,
      isDeleted: item?.isDeleted,
      createdBy: item?.createdBy,
      updatedBy: item?.updatedBy,
      deletedBy: item?.deletedBy,
      createdAt: item?.createdAt,
      updatedAt: item?.updatedAt,
      deletedAt: item?.deletedAt,
      workflowDefinition: item?.workflowDefinition ? {
        id: item?.workflowDefinition?.id,
        code: item?.workflowDefinition?.code,
        name: item?.workflowDefinition?.name,
      } : null,
      stepType: item?.stepType ? {
        id: item?.stepType?.id,
        keyName: item?.stepType?.keyName,
      } : null,
      schema: item?.schema ? {
        id: item?.schema?.id,
        name: item?.schema?.name,
        version: item?.schema?.version,
      } : null,
    }
  }

  async createWorkflowStep(data: any, meta?: any) {
    try {
      const workflowDictionary = await this.repo.findFirst(
        "workflowDictionary",
        {
          id: data.workflowDictionaryId,
          isDeleted: false,
        }
      );

      if (!workflowDictionary) {
        return ResponseFactory.notFound(
          `Workflow dictionary with id ${data.workflowDictionaryId} not found`
        );
      }
      const Step = await this.repo.findFirst("orchestKeyValueStore", {
        id: data.stepTypeId,
        isDeleted: false,
      });

      if (!Step) {
        return ResponseFactory.notFound(
          `Workflow Step with id ${data.stepTypeId} not found`
        );
      }
      if (data.schemaId) {
        let schemaExists = await this.grpcValidator.verify(
          "api_engine",
          "GetSchema",
          { id: data.schemaId },
          "schema",
          { returnData: true }
        );

        if (!schemaExists) {
          return ResponseFactory.notFound("schema not found");
        }
      }
      // Check for duplicate step code
      const existingStep = await this.repo.findFirst("workflowStep", {
        workflowDictionaryId: data.workflowDictionaryId,
        stepCode: data.stepCode,
        isDeleted: false,
      });

      if (existingStep) {
        throw ResponseFactory.conflict(
          `Step with code '${data.stepCode}' already exists in this workflow`
        );
      }

      const workflowStep = await this.repo.create("workflowStep", {
        workflowDictionaryId: data.workflowDictionaryId,
        stepCode: data.stepCode,
        stepName: data.stepName,
        stepTypeId: data.stepTypeId,
        stepOrder: data.stepOrder,
        isParallel: data.isParallel ?? false,
        isOptional: data.isOptional ?? false,
        config: data.config,
        schemaId: data.schemaId || null,
        isActive: data.isActive ?? true,
        createdBy: data.created_by || null,
      }) as any;
      await this.auditHelper.log({
        entityTypeId: 'workflowStep',
        entityId: workflowStep.id,
        actionDesc: "CREATE",
        sourceService: 'orchestration-svc',
        severity: "INFO",
        fullBeforeData: null,
        deltaData: workflowStep,
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
        performedByName: meta?.username,
        performedBy: meta?.createdBy,
        eventCategory: 'DOMAIN',
      }).catch((err) => this.logger.error("Audit log failed", err));

      const protoMessage = this.WorkflowStepResponse(workflowStep);
      return protoMessage;
    } catch (error) {
      await this.auditHelper.log({
        entityTypeId: 'workflowStep',
        actionDesc: "CREATE",
        sourceService: 'orchestration-svc',
        severity: "ERROR",
        fullBeforeData: null,
        metadata: { error: error.message, stack: error.stack },
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
        performedByName: meta?.username,
        performedBy: meta?.createdBy,
        eventCategory: 'DOMAIN',
      }).catch((err) => this.logger.error("Audit log failed", err));

      console.error("Error in createWorkflowStep:", error);
      throw error;
    }
  }

  async getWorkflowStep(id: string, meta?: any) {
    try {
      const workflowStep = await this.repo.findActiveById<any>(
        'workflowStep',
        id,
        undefined,
        {
          workflowDefinition: true,
          stepType: true,
        }
      );
      if (!workflowStep || workflowStep.workflowDefinition?.isDeleted || workflowStep.stepType?.isDeleted) {
        throw ResponseFactory.notFound('Workflow step not found');
      }


      let [schema] = await Promise.all([
        workflowStep.schemaId ? safe(
          this.grpcValidator.verify(
            'api_engine',
            'GetSchema',
            { id: workflowStep.schemaId },
            'schema',
            { returnData: true }
          )
        ) : null
      ])
      if (workflowStep.schemaId && !schema) {
        return ResponseFactory.notFound('Workflow step not found');

      }



      let result = {
        ...workflowStep,
        schema
      }
      if (meta?.authorization) {
        await this.auditHelper.log({
          entityTypeId: 'workflowStep',
          entityId: id,
          actionDesc: "VIEW",
          sourceService: 'orchestration-svc',
          severity: "INFO",
          fullBeforeData: null,
          deltaData: result,
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: 'DOMAIN',
        }).catch((err) => this.logger.error("Audit log failed", err));
      }
      return this.WorkflowStepResponse(result);
    } catch (error) {
      if (meta?.authorization) {
        await this.auditHelper.log({
          entityTypeId: 'workflowStep',
          actionDesc: "VIEW",
          sourceService: 'orchestration-svc',
          severity: "ERROR",
          fullBeforeData: null,
          metadata: { error: error.message, stack: error.stack },
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: 'DOMAIN',
        }).catch((err) => this.logger.error("Audit log failed", err));
      }
      throw error
    }
  }

  async updateWorkflowStep(id: string, dto: any, meta?: any) {
    try {
      const workflowStep = await this.repo.findFirst("workflowStep", {
        id,
        isDeleted: false,
      });

      if (!workflowStep) {
        throw ResponseFactory.notFound("Workflow step not found");
      }

      // Validate workflow dictionary if being updated
      if (dto.workflowDictionaryId !== undefined) {
        const workflowDictionary = await this.repo.findFirst(
          "workflowDictionary",
          {
            id: dto.workflowDictionaryId,
            isDeleted: false,
          }
        );

        if (!workflowDictionary) {
          throw ResponseFactory.notFound(
            `Workflow dictionary with id ${dto.workflowDictionaryId} not found`
          );
        }
      }
      if (dto.stepTypeId) {
        const Step = await this.repo.findFirst("orchestKeyValueStore", {
          id: dto.stepTypeId,
          isDeleted: false,
        });

        if (!Step) {
          return ResponseFactory.notFound(
            `Workflow Step with id ${dto.stepTypeId} not found`
          );
        }
      }
      if (dto.schemaId) {
        let schemaExists = await this.grpcValidator.verify(
          "api_engine",
          "GetSchema",
          { id: dto.schemaId },
          "schema",
          { returnData: true }
        );

        if (!schemaExists) {
          return ResponseFactory.notFound("schema not found");
        }
      }
      if (dto.stepCode !== undefined || dto.workflowDictionaryId !== undefined) {
        const targetWorkflowId =
          dto.workflowDictionaryId || (workflowStep as any).workflowDictionaryId;
        const targetStepCode = dto.stepCode || (workflowStep as any).stepCode;

        const existingStep = await this.repo.findFirst("workflowStep", {
          workflowDictionaryId: targetWorkflowId,
          stepCode: targetStepCode,
          isDeleted: false,
        });

        if (existingStep && (existingStep as any).id !== id) {
          throw ResponseFactory.conflict(
            `Step with code '${targetStepCode}' already exists in this workflow`
          );
        }
      }

      // Build update data (map camelCase proto to Prisma snake_case)
      const updateData: any = {};
      if (dto.workflowDictionaryId !== undefined)
        updateData.workflowDictionaryId = dto.workflowDictionaryId;
      if (dto.stepCode !== undefined) updateData.stepCode = dto.stepCode;
      if (dto.stepName !== undefined) updateData.stepName = dto.stepName;
      if (dto.stepTypeId !== undefined) updateData.stepTypeId = dto.stepTypeId;
      if (dto.stepOrder !== undefined) updateData.stepOrder = dto.stepOrder;
      if (dto.isParallel !== undefined) updateData.isParallel = dto.isParallel;
      if (dto.isOptional !== undefined) updateData.isOptional = dto.isOptional;
      if (dto.config !== undefined) updateData.config = dto.config;
      if (dto.schemaId !== undefined) updateData.schemaId = dto.schemaId;
      if (dto.isActive !== undefined) updateData.isActive = dto.isActive;
      if (dto.updated_by !== undefined) updateData.updatedBy = dto.updated_by;

      const updated = await this.repo.update("workflowStep", { id }, updateData);
      await this.auditHelper.log({
        entityTypeId: 'workflowStep',
        entityId: id,
        actionDesc: "UPDATE",
        sourceService: 'orchestration-svc',
        severity: "INFO",
        fullBeforeData: null,
        fullAfterData: updateData,
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
        performedByName: meta?.username,
        performedBy: meta?.createdBy,
        eventCategory: 'DOMAIN',
      }).catch((err) => this.logger.error("Audit log failed", err));

      return this.WorkflowStepResponse(updated);
    } catch (error) {
      await this.auditHelper.log({
        entityTypeId: 'workflowStep',
        actionDesc: "UPDATE",
        sourceService: 'orchestration-svc',
        severity: "ERROR",
        fullBeforeData: null,
        metadata: { error: error.message, stack: error.stack },
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
        performedByName: meta?.username,
        performedBy: meta?.createdBy,
        eventCategory: 'DOMAIN',
      }).catch((err) => this.logger.error("Audit log failed", err));

      throw error
    }
  }

  async listWorkflowSteps(payload: any) {
    try {
      let {
        page = 1,
        limit = 10,
        filters = {},
        sortBy = 'stepOrder',
        sortOrder = 'asc',
        searchTerm,
        dropdown = false,
      } = payload;

      page = Number(page) > 0 ? Number(page) : 1;
      limit = Number(limit) > 0 ? Number(limit) : 10;

      const { where, orderBy, take, skip, select } = buildQueryOptions({
        entityName: 'workflowStep',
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

      where.workflowDefinition = { isDeleted: false };
      where.stepType = { isDeleted: false };
      where.dependencies = { none: { isDeleted: true } };
      where.dependents = { none: { isDeleted: true } };
      where.bindings = { none: { isDeleted: true } };
      where.fieldMappings = { none: { isDeleted: true } };
      where.stepInstances = { none: { isDeleted: true } };
      where.insurerWorkflowConfigs = { none: { isDeleted: true } };

      const query: any = {
        where,
        orderBy,
      };

      if (dropdown) {
        query.select = {
          ...select,
          schemaId: true,
        };
      } else {
        query.include = {
          workflowDefinition: true,
          stepType: true,
          dependencies: true,
          dependents: true,
          bindings: true,
          fieldMappings: true,
          stepInstances: true,
          insurerWorkflowConfigs: true,
        };
        query.take = take;
        query.skip = skip;
      }

      const [steps, total] = await Promise.all([
        this.repo.findAll<any>('workflowStep', query),
        this.repo.count<any>('workflowStep', where),
      ]);

      const enrichedSteps = await Promise.all(
        steps.map(async (step: any) => {
          let schema: any = null;

          if (step.schemaId) {
            schema = await safe(
              this.grpcValidator.verify(
                'api_engine',
                'GetSchema',
                { id: step.schemaId },
                'schema',
                { returnData: true }
              )
            );
          }

          return { ...step, schema };
        })
      );
      const mappedItems = enrichedSteps?.map(item => this.WorkflowStepResponse(item)) ?? [];

      return {
        items: mappedItems,
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      };
    } catch (error) {
      this.logger.error(
        {
          action: "LIST_WORKFLOW_STEP_ERROR",
          error: error.message,
          stack: error.stack,

        },
        "Error occurred while listing workflow step"
      );

      throw error;
    }
  }


  async deleteWorkflowSteps(ids: string[], meta?: any) {
    try {
      if (!ids || ids.length === 0) {
        throw ResponseFactory.badRequest(
          "At least one ID is required for deletion"
        );
      }

      const existing = await this.repo.findAll("workflowStep", {
        where: { id: { in: ids }, isDeleted: false },
      });

      const foundIds = existing.map((step: any) => step.id);
      const notFoundIds = ids.filter((id) => !foundIds.includes(id));

      await Promise.all(
        foundIds.map((id: string) =>
          this.repo.update(
            "workflowStep",
            { id },
            {
              isDeleted: true,
              deletedBy: meta?.createdBy,
              deletedAt: new Date(),
            }
          )
        )
      );
      await this.auditHelper.log({
        entityTypeId: 'workflowBinding',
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
      }).catch((err) => this.logger.error("Audit log failed", err));


      // Return proto DeleteWorkflowStepsResponse
      return {
        success: notFoundIds.length === 0,
        deleted_count: foundIds.length,
        failed_ids: notFoundIds,
      };
    } catch (error) {
      await this.auditHelper.log({
        entityTypeId: 'workflowStep',
        entityId: Array.isArray(ids) ? ids.join(",") : ids,
        actionDesc: "DELETE",
        sourceService: 'orchestration-svc',
        severity: "ERROR",
        fullBeforeData: null,
        metadata: { error: error.message, stack: error.stack },
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
        performedByName: meta?.username,
        performedBy: meta?.createdBy,
        eventCategory: 'DOMAIN',
      }).catch((err) => this.logger.error("Audit log failed", err));

      throw error
    }
  }



}
