import { RepositoryService } from "@app/shared/repositories/prisma.respository";
import { Inject, Injectable } from "@nestjs/common";
import { AuditPublisher } from "@app/shared/audit-log/audit-publisher";
import type { Logger } from "pino";
import {
  CreateWorkflowStepFieldMappingDto,
  UpdateWorkflowStepFieldMappingDto,
} from "./dto/workflow-step-field-mapping.dto";
import { ResponseFactory } from "@app/shared";
import { ResponseMessages } from "@app/shared/utils/response-messages";
import { WorkflowStepFieldMapping } from "./interface/workflow-step-field-mapping.interface";
import { buildQueryOptions } from "@app/shared/utils/query-utils";
import { DynamicGrpcValidationService } from "@app/shared/grpc/validation/dynamic-grpc-validation.service";
import { safe } from "@app/shared/utils/safe-execute";

@Injectable()
export class WorkflowStepFieldMappingService {
  constructor(
    private readonly repo: RepositoryService,
    private readonly auditHelper: AuditPublisher,
    private readonly grpcValidator: DynamicGrpcValidationService,
    @Inject("LOGGER") private readonly logger: Logger
  ) {
  }
  private WorkflowStepFieldMappingResponse(item) {
    return {
      id: item?.id,
      workflowStepId: item?.workflowStepId,
      workflowStep: item?.workflowStep ? {
        id: item?.workflowStep?.id,
        stepCode: item?.workflowStep?.stepCode,
        stepName: item?.workflowStep?.stepName,
        stepTypeId: item?.workflowStep?.stepTypeId,
        stepOrder: item?.workflowStep?.stepOrder,
      } : null,
      fieldId: item?.fieldId,
      field: item?.field ? {
        id: item?.field?.id,
        name: item?.field?.name,
        label: item?.field?.label,
      } : null,
      externalField: item?.externalField,
      dataDirectionId: item?.dataDirectionId,
      mappingConfig: item?.mappingConfig,
      isActive: item?.isActive,
      createdBy: item?.createdBy,
      updatedBy: item?.updatedBy,
      createdAt: item?.createdAt,
      updatedAt: item?.updatedAt,
      dataDirection: item?.dataDirection ? {
        id: item?.dataDirection?.id,
        keyName: item?.dataDirection?.keyName
      } : null,
    }
  }

  async createWorkflowStepFieldMapping(
    payload: { meta?: any } & CreateWorkflowStepFieldMappingDto
  ): Promise<any> {
    const { meta, ...dto } = payload;
    try {
      const workflowstepExists = await this.repo.findFirst("workflowStep", {
        id: dto.workflowStepId,
        isDeleted: false,
      });
      if (!workflowstepExists) {
        this.logger.warn(
          `workflowStep not found for workflowStepId: ${dto.workflowStepId}`
        );

        return ResponseFactory.notFound(
          ResponseMessages.WORKFLOW_BINDING.WORKFLOW_STEP_NOT_FOUND
        );
      }
      const fieldExists = await this.grpcValidator.verify(
        "api_engine",
        "GetFieldDictionary",
        { id: dto.fieldId },
        "fieldDictionary",
        { returnData: true }
      );
      if (!fieldExists) {
        this.logger.warn(`field not found for fieldId: ${dto.fieldId}`);

        return ResponseFactory.notFound(
          ResponseMessages.FIELD_DICTIONARY.NOT_FOUND
        );
      }
      console.log( dto.dataDirectionId," dto.dataDirectionId")
      const dataExists = await this.repo.findFirst("orchestKeyValueStore", {
        id: dto.dataDirectionId,
        isDeleted: false,
      });
      console.log(dataExists,"dataExists")
      if (!dataExists) {
        this.logger.warn(
          `field not found for dataDirectionId: ${dto.dataDirectionId}`
        );

        return ResponseFactory.notFound(
          ResponseMessages.API_ENDPOINT.DATA_DIRECTION_NOT_FOUND
        );
      }

      const workflowbindingExists = await this.repo.findFirst(
        "workflowStepFieldMapping",
        {
          workflowStepId: dto.workflowStepId,
          fieldId: dto.fieldId,
          dataDirectionId: dto.dataDirectionId,
          isDeleted: false,
        }
      );

      if (workflowbindingExists) {
        return ResponseFactory.conflict(
          ResponseMessages.WORKFLOW_BINDING.ALREADY_EXISTS
        );
      }

      const newWorkflowBinding = await this.repo.create<
        WorkflowStepFieldMapping,
        Partial<WorkflowStepFieldMapping>
      >("workflowStepFieldMapping", {
        workflowStepId: dto.workflowStepId,
        fieldId: dto.fieldId,
        externalField: dto.externalField,
        mappingConfig: dto.mappingConfig,
        dataDirectionId: dto.dataDirectionId,
        isActive: dto.isActive ?? true,
        createdBy: meta?.createdBy,
      });

      this.logger.info(
        `Workflow Binding created successfully: ${newWorkflowBinding.id}`
      );
      await this.auditHelper
        .log({
          entityTypeId: 'workflowStepFieldMapping',
          entityId: newWorkflowBinding.id,
          actionDesc: "CREATE",
          sourceService: 'orchestration-svc',
          severity: "INFO",
          fullBeforeData: null,
          deltaData: newWorkflowBinding,
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: 'DOMAIN',
        })
        .catch((err) => console.error("Audit log failed", err));

      return this.WorkflowStepFieldMappingResponse(newWorkflowBinding);
    } catch (error) {
      this.logger.error({
        action: "CREATE_WORKFLOW_BINDING_ERROR",
        error: error.message,
        stack: error.stack,
      });

      await this.auditHelper
        .log({
          entityTypeId: 'workflowStepFieldMapping',
          actionDesc: "CREATE",
          sourceService: 'orchestration-svc',
          severity: "ERROR",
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
        })
        .catch((err) => console.error("Audit log failed", err));

      throw error;
    }
  }

  async getWorkflowStepFieldMapping(id: string, meta?: any) {
    try {
      const workflow = await this.repo.findActiveById<any>(
        'workflowStepFieldMapping',
        id,
        undefined,
        { workflowStep: true }
      );

      if (!workflow || workflow.workflowStep?.isDeleted) {
        this.logger.warn(
          { action: "GET_WORKFLOW_STEP_FIELD_MAPPING_NOT_FOUND", id },
          "workflow step field mapping not found"
        );
        return ResponseFactory.notFound(
          ResponseMessages.WORKFLOW_STEP_FIELD_MAPPING.NOT_FOUND
        );
      }

      const [fieldData, dataDirection] = await Promise.all([
        workflow.fieldId
          ? safe(
            this.grpcValidator.verify(
              'api_engine',
              'GetFieldDictionary',
              { id: workflow.fieldId },
              'fieldDictionary',
              { returnData: true }
            )
          )
          : null,

        workflow.dataDirectionId
          ? safe(
            this.repo.findFirst(
              'orchestKeyValueStore',
              { id: workflow.dataDirectionId, isDeleted: false }
            )
          )
          : null,
      ]);
      if (workflow.fieldId && !fieldData) {
        return ResponseFactory.notFound(
          ResponseMessages.WORKFLOW_STEP_FIELD_MAPPING.NOT_FOUND
        );
      }
      if (workflow.dataDirectionId && !dataDirection) {
        return ResponseFactory.notFound(
          ResponseMessages.WORKFLOW_STEP_FIELD_MAPPING.NOT_FOUND
        );
      }

      const result = {
        ...workflow,
        field: fieldData ?? null,
        dataDirection: dataDirection ?? null,
      };

      this.logger.info(
        { action: 'GET_WORKFLOW_STEP_FIELD_MAPPING_SUCCESS', id },
        'Workflow step field mapping details fetched successfully'
      );
      if (meta?.authorization) {
        await this.auditHelper.log({
          entityTypeId: 'workflowStepFieldMapping',
          entityId: id,
          actionDesc: 'VIEW',
          sourceService: 'orchestration-svc',
          severity: 'INFO',
          fullBeforeData: null,
          deltaData: workflow,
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
      }
      return this.WorkflowStepFieldMappingResponse(result);
    } catch (error) {
      this.logger.error(
        {
          action: 'GET_WORKFLOW_STEP_FIELD_MAPPING_ERROR',
          id,
          error: error.message,
          stack: error.stack,
        },
        'Error while fetching workflow step field mapping'
      );
      if (meta?.authorization) {
        await this.auditHelper.log({
          entityTypeId: 'workflowStepFieldMapping',
          entityId: id,
          actionDesc: "VIEW",
          sourceService: 'orchestration-svc',
          severity: "ERROR",
          fullBeforeData: null,
          fullAfterData: null,
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: 'DOMAIN',
        })
          .catch((err) => console.error("Audit log failed", err));
      }
      throw error;
    }
  }

  async updateWorkflowStepFieldMapping(
    id: string,
    dto: UpdateWorkflowStepFieldMappingDto,
    meta?: any
  ) {
    try {
      const existing = await this.repo.findFirst<WorkflowStepFieldMapping>(
        "workflowStepFieldMapping",
        { id, isDeleted: false }
      );

      if (!existing) {
        this.logger.warn(
          { action: "UPDATE_WORKFLOW_STEP_FIELD_MAPPING_NOT_FOUND", id },
          "Workflow step field mapping not found"
        );
        return ResponseFactory.notFound(
          ResponseMessages.WORKFLOW_BINDING.NOT_FOUND
        );
      }

      if (dto.workflowStepId) {
        const workflowExists = await this.repo.findFirst("workflowStep", {
          id: dto.workflowStepId,
          isDeleted: false,
        });

        if (!workflowExists) {
          return ResponseFactory.notFound(
            ResponseMessages.WORKFLOW_BINDING.WORKFLOW_STEP_NOT_FOUND
          );
        }
      }

      let fieldExists: any = null;

      // Validate fieldId ONLY if provided
      if (dto.fieldId) {
        fieldExists = await this.grpcValidator.verify(
          'api_engine',
          'GetFieldDictionary',
          { id: dto.fieldId },
          'fieldDictionary',
          { returnData: true }
        );

        if (!fieldExists) {
          this.logger.warn(`field not found for fieldId: ${dto.fieldId}`);
          return ResponseFactory.notFound(ResponseMessages.FIELD_DICTIONARY.NOT_FOUND);
        }
      }



      if (dto.dataDirectionId) {
        const dataExists = await this.repo.findFirst("orchestKeyValueStore", {
          id: dto.dataDirectionId,
          isDeleted: false,
        });

        if (!dataExists) {
          return ResponseFactory.notFound(
            ResponseMessages.API_ENDPOINT.DATA_DIRECTION_NOT_FOUND
          );
        }
      }

      if (dto.workflowStepId || dto.fieldId || dto.dataDirectionId) {
        const conflictCheck = await this.repo.findFirst(
          "workflowStepFieldMapping",
          {
            workflowStepId: dto.workflowStepId ?? existing.workflowStepId,
            fieldId: dto.fieldId ?? existing.fieldId,
            dataDirectionId: dto.dataDirectionId ?? existing.dataDirectionId,
            isDeleted: false,
            NOT: { id },
          }
        );

        if (conflictCheck) {
          return ResponseFactory.conflict(
            ResponseMessages.WORKFLOW_BINDING.ALREADY_EXISTS
          );
        }
      }

      const updatedWorkflow = await this.repo.update<
        WorkflowStepFieldMapping,
        Partial<WorkflowStepFieldMapping>
      >(
        "workflowStepFieldMapping",
        { id },
        {
          workflowStepId: dto.workflowStepId ?? existing.workflowStepId,
          fieldId: dto.fieldId ?? existing.fieldId,
          externalField: dto.externalField ?? existing.externalField,
          mappingConfig: dto.mappingConfig ?? existing.mappingConfig,
          dataDirectionId: dto.dataDirectionId ?? existing.dataDirectionId,
          isActive: dto.isActive ?? existing.isActive,
          updatedBy: meta?.updatedBy,
        }
      );

      this.logger.info(
        { action: "UPDATE_WORKFLOW_STEP_FIELD_MAPPING_SUCCESS", id },
        "Workflow step field mapping updated successfully"
      );

      await this.auditHelper
        .log({
          entityTypeId: 'workflowStepFieldMapping',
          entityId: id,
          actionDesc: "UPDATE",
          sourceService: 'orchestration-svc',
          severity: "INFO",
          fullBeforeData: existing,
          fullAfterData: updatedWorkflow,
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: 'DOMAIN',
        })
        .catch((err) =>
          this.logger.error({ action: "AUDIT_LOG_FAILED", err: err.message })
        );

      return this.WorkflowStepFieldMappingResponse(updatedWorkflow);
    } catch (error) {
      this.logger.error(
        {
          action: "UPDATE_WORKFLOW_STEP_FIELD_MAPPING_ERROR",
          id,
          error: error.message,
          stack: error.stack,
        },
        "Error while updating workflow step field mapping"
      );

      await this.auditHelper
        .log({
          entityTypeId: 'workflowStepFieldMapping',
          entityId: id,
          actionDesc: "UPDATE",
          sourceService: 'orchestration-svc',
          severity: "ERROR",
          fullBeforeData: null,
          fullAfterData: null,
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          metadata: { error: error.message, stack: error.stack },
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: 'DOMAIN',
        })
        .catch((err) => console.error("Audit log failed", err));

      throw error;
    }
  }

  async deleteWorkflowStepFieldMapping(ids: string[] | string, meta?: any) {
    try {
      let idArray: string[] = [];

      if (Array.isArray(ids)) {
        idArray = ids.filter(Boolean);
      } else if (typeof ids === "string") {
        idArray = ids
          .split(",")
          .map((id) => id.trim())
          .filter(Boolean);
      }

      const existingWorkflowBinding =
        await this.repo.findAll<WorkflowStepFieldMapping>(
          "workflowStepFieldMapping",
          {
            where: { id: { in: idArray }, isDeleted: false },
          }
        );
      if (!existingWorkflowBinding.length) {
        return ResponseFactory.notFound(
          ResponseMessages.WORKFLOW_BINDING.NOT_FOUND
        );
      }

      const foundIds = existingWorkflowBinding.map((a) => a.id);
      const notFoundIds = idArray.filter((id) => !foundIds.includes(id));

      if (notFoundIds.length > 0) {
        this.logger.warn(
          {
            action: "DELETE_WORKFLOW_STEP_FIELD_MAPPING_NOT_FOUND",
            notFoundIds,
          },
          "Some Workflow Step Field Mapping IDs not found or already deleted"
        );

        return ResponseFactory.notFound(
          `Workflow Step Field Mapping with IDs ${notFoundIds.join(", ")} not found or already deleted.`
        );
      }

      await this.repo.updateMany(
        "workflowStepFieldMapping",
        { id: { in: foundIds } },
        {
          isDeleted: true,
          deletedAt: new Date(),
          deletedBy: meta?.createdBy,
        }
      );

      await this.auditHelper.log({
        entityTypeId: 'workflowStepFieldMapping',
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
      });

      this.logger.info(
        {
          action: "DELETE_WORKFLOW_STEP_FIELD_MAPPING_SUCCESS",
          deletedIds: foundIds,
        },
        `Deleted ${foundIds.length} Workflow Binding successfully`
      );
    } catch (error) {
      this.logger.error(
        {
          action: "DELETE_WORKFLOW_STEP_FIELD_MAPPING_ERROR",
          ids,
          error: error.message,
          stack: error.stack,
        },
        "Error occurred while deleting workflow binding"
      );

      await this.auditHelper
        .log({
          entityTypeId: 'workflowStepFieldMapping',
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

      throw error;
    }
  }

  async listWorkflowStepFieldMapping(pagination: {
    page?: number;
    limit?: number;
    filters?: Record<string, any>;
    sortBy?: string;
    sortOrder?: "asc" | "desc";
    searchTerm?: string;
    dropdown?: boolean;
  }) {
    try {
      let {
        page = 1,
        limit = 10,
        filters = {},
        sortBy = "createdAt",
        sortOrder = "desc",
        searchTerm,
        dropdown = false,
      } = pagination;


      const { where, orderBy, take, skip } = buildQueryOptions({
        entityName: "workflowStepFieldMapping",
        filters,
        searchTerm,
        sortBy,
        sortOrder,
        page,
        limit,
        dropdown,
        deletedField: "isDeleted",
      });

      where.isDeleted = false;

      const query: any = {
        where,
        orderBy,
        include: {
          workflowStep: true
        },
      };

      if (!dropdown && take) query.take = take;
      if (!dropdown && skip) query.skip = skip;


      const [items] = await Promise.all([
        this.repo.findAll<any>("workflowStepFieldMapping", query),
        this.repo.count<any>("workflowStepFieldMapping", where),
      ]);

      const validatedItems = (
        await Promise.all(
          items.map(async (item: any) => {
            if (!item.workflowStep) return null;

            const [fieldData, dataDirection] = await Promise.all([
              item.fieldId
                ? safe(
                  this.grpcValidator.verify(
                    "api_engine",
                    "GetFieldDictionary",
                    { id: item.fieldId },
                    "fieldDictionary",
                    { returnData: true }
                  )
                )
                : null,

              item.dataDirectionId
                ? this.repo.findFirst("orchestKeyValueStore", {
                  id: item.dataDirectionId,
                  isDeleted: false,
                })
                : null,
            ]);

            if (
              (item.fieldId && !fieldData) ||
              (item.dataDirectionId && !dataDirection)
            ) {
              return null;
            }

            return {
              ...item,
              field: fieldData ?? null,
              dataDirection: dataDirection ?? null,
            };
          })
        )
      ).filter(Boolean);
      const responseItems = dropdown
        ? validatedItems.map((i) => ({ id: i.id, workflowStepId: i.workflowStepId, fieldId: i.fieldId, externalField: i.externalField }))
        : validatedItems;

      const total = responseItems.length;
      return {
        items: responseItems?.map(item => this.WorkflowStepFieldMappingResponse(item)),
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      };
    } catch (error) {
      this.logger.error(
        {
          action: "LIST_WORKFLOW_STEP_FIELD_MAPPING_ERROR",
          error: error.message,
          stack: error.stack,

        },
        "Error occurred while listing workflow step mapping"
      );

      throw error;
    }
  }



}
