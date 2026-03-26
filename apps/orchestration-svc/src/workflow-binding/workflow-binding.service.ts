import { RepositoryService } from "@app/shared/repositories/prisma.respository";
import { Inject, Injectable } from "@nestjs/common";
import { AuditPublisher } from "@app/shared/audit-log/audit-publisher";
import type { Logger } from "pino";
import {
  CreateWorkflowBindingDto,
  UpdateWorkflowBindingDto,
} from "./dto/workflow-binding.dto";
import { ResponseFactory } from "@app/shared";
import { ResponseMessages } from "@app/shared/utils/response-messages";
import {
  WorkflowBinding,
  WorkflowStep,
} from "./interface/workflow-binding.interface";
import { buildQueryOptions } from "@app/shared/utils/query-utils";
import { OrchestrationKeyValueStore } from "../orchestration-key-value-store/interface/orchestration-key-value-store.interface";
import { DynamicGrpcValidationService } from "@app/shared/grpc/validation/dynamic-grpc-validation.service";
import { DynamicBindingValidatorService } from "./validators/dynamic-binding-validator.service";
import { safe } from "@app/shared/utils/safe-execute";

@Injectable()
export class WorkflowBindingService {
  constructor(
    private readonly auditHelper: AuditPublisher,
    private readonly repo: RepositoryService,
    private readonly grpc: DynamicGrpcValidationService,
    private readonly bindingValidator: DynamicBindingValidatorService,
    @Inject("LOGGER") private readonly logger: Logger
  ) { }

  private WorkflowBindingResponse(item) {
    if (!item) return null;
    return {
      id: item?.id,
      workflowStepId: item?.workflowStepId,
      workflowStep: item?.workflowStep,
      bindingTypeId: item?.bindingTypeId,
      bindingId: item?.bindingId,
      bindingConfig: item?.bindingConfig,
      environmentId: item?.environmentId,
      isActive: item?.isActive,
      createdBy: item?.createdBy,
      updatedBy: item?.updatedBy,
      createdAt: item?.createdAt,
      updatedAt: item?.updatedAt,
      bindingType: item?.bindingType ? {
        id: item?.bindingType?.id,
        keyName: item?.bindingType?.keyName,
      } : null,
      environment: item?.environment ? {
        id: item?.environment?.id,
        keyName: item?.environment?.keyName,
      } : null,
      bindingData: item?.bindingData ? {
        id: item?.bindingData?.id,
        gInsurerId: item?.bindingData?.gInsurerId,
        gInsurerName: item?.bindingData?.gInsurerName,
        lastCheckedAt: item?.bindingData?.lastCheckedAt,
        apiRegistryId: item?.bindingData?.apiRegistryId,
        apiEndpointId: item?.bindingData?.apiEndpointId,
        name:
          item?.bindingData?.operationCode ??
          item?.bindingData?.name ??
          item?.bindingData?.gInsurerName ??
          null,
        apiCategoryId: item?.bindingData?.apiCategoryId,
        apiRegistry: item?.bindingData?.apiRegistry ? {
          id: item?.bindingData?.apiRegistry?.id,
          name: item?.bindingData?.apiRegistry?.name,
          code: item?.bindingData?.apiRegistry?.code,
        } : null,
        apiCategory: item?.bindingData?.apiCategory ? {
          id: item?.bindingData?.apiCategory?.id,
          keyName: item?.bindingData?.apiCategory?.keyName,
        } : null,
        endpoint: item?.bindingData?.endpoint ? {
          id: item?.bindingData?.endpoint?.id,
          apiRegistryId: item?.bindingData?.endpoint?.apiRegistryId,
          apiRegistry: item?.bindingData?.endpoint?.apiRegistry,
          endpointUrl: item?.bindingData?.endpoint?.endpointUrl,
        } : null,
      } : null,

    }
  }

  async createWorkflowBinding(
    payload: { meta?: any } & CreateWorkflowBindingDto
  ): Promise<any> {
    const { meta, ...dto } = payload;
    try {
      const workflowstepExists = await this.repo.findFirst<WorkflowStep>(
        "workflowStep",
        { id: dto.workflowStepId, isDeleted: false }
      );
      if (!workflowstepExists) {
        this.logger.warn(`workflowStep not found for workflowStepId: ${dto.workflowStepId}`);
        return ResponseFactory.notFound(
          ResponseMessages.WORKFLOW_BINDING.WORKFLOW_STEP_NOT_FOUND
        );
      }

      const bindingTypeExists = await this.repo.findFirst<OrchestrationKeyValueStore>(
        "orchestKeyValueStore",
        { id: dto.bindingTypeId, isDeleted: false }
      );
      if (!bindingTypeExists) {
        return ResponseFactory.notFound(
          ResponseMessages.WORKFLOW_BINDING.BINDING_TYPE_NOT_FOUND
        );
      }

      await this.bindingValidator.validate(bindingTypeExists.code, dto.bindingId);
      const environmentExists = await this.bindingValidator.validate(
        "environment",
        dto.environmentId
      );
      if (!environmentExists) {
        return ResponseFactory.notFound(
          ResponseMessages.WORKFLOW_BINDING.ENVIRONMENT_NOT_FOUND
        );
      }

      const workflowbindingExists = await this.repo.findFirst('workflowBinding', {
        workflowStepId: dto.workflowStepId,
        bindingTypeId: dto.bindingTypeId,
        bindingId: dto.bindingId,
        environmentId: dto.environmentId,
        isDeleted: false,
      });
      if (workflowbindingExists) {
        return ResponseFactory.conflict(
          ResponseMessages.WORKFLOW_BINDING.ALREADY_EXISTS
        );
      }

      const newWorkflowBinding = await this.repo.create<WorkflowBinding, Partial<WorkflowBinding>>(
        "workflowBinding",
        {
          workflowStepId: dto.workflowStepId,
          bindingTypeId: dto.bindingTypeId,
          bindingId: dto.bindingId,
          bindingConfig: dto.bindingConfig,
          environmentId: dto.environmentId,
          isActive: dto.isActive ?? true,
          createdBy: meta?.createdBy,
        }
      );

      await this.auditHelper.log({
        entityTypeId: 'workflowBinding',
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
      }).catch((err) => this.logger.error("Audit log failed", err));

      this.logger.info(`Workflow Binding created successfully: ${newWorkflowBinding.id}`);
      return this.WorkflowBindingResponse(workflowbindingExists);

    } catch (error) {
      this.logger.error({
        action: "CREATE_WORKFLOW_BINDING_ERROR",
        error: error.message,
        stack: error.stack,
      });

      await this.auditHelper.log({
        entityTypeId: 'workflowBinding',
        actionDesc: "CREATE",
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
      }).catch((err) => this.logger.error("Audit log failed", err));

      throw error;
    }
  }


  async getWorkflowBinding(id: string, meta?: any) {
    try {
      const workflowBinding = await this.repo.findActiveById<WorkflowBinding>(
        "workflowBinding",
        id,
        undefined,
        { workflowStep: true, bindingType: true }
      );
      if (!workflowBinding) {
        this.logger.warn(`WorkflowBinding not found for id: ${id}`);
        return ResponseFactory.notFound(
          ResponseMessages.WORKFLOW_BINDING.NOT_FOUND
        );
      }
      let environment: any = null;
      let bindingData = null;

      if (workflowBinding.environmentId) {
        const envResponse = await safe(
          this.grpc.verify(
            "api_engine",
            "GetApiEngineKeyValueStore",
            { id: workflowBinding.environmentId },
            "environment",
            { returnData: true },
          )
        );

        if (!envResponse) {
          return ResponseFactory.notFound(
            `Environment with id ${workflowBinding.environmentId} does not exist`
          );
        }

        environment = envResponse;
      }

      try {
        bindingData = await this.bindingValidator.fetch(
          workflowBinding.bindingType?.code,
          workflowBinding.bindingId
        );
      } catch (err) {
        this.logger.warn(
          { id, type: workflowBinding.bindingType?.keyName },
          'Unsupported binding type, skipping bindingData'
        );
      }


      const response = { ...workflowBinding, bindingData, environment };

      if (meta?.authorization) {
        await this.auditHelper.log({
          entityTypeId: 'workflowBinding',
          entityId: workflowBinding.id,
          actionDesc: "VIEW",
          sourceService: 'orchestration-svc',
          severity: "INFO",
          fullBeforeData: null,
          deltaData: response,
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: 'DOMAIN',
        });
      }
      this.logger.info(`WorkflowBinding fetched successfully: ${workflowBinding.id}`);
      return this.WorkflowBindingResponse(response);

    } catch (error) {
      this.logger.error({
        action: "GET_WORKFLOW_BINDING_ERROR",
        error: error.message,
        stack: error.stack,
      });
      if (meta?.authorization) {
        await this.auditHelper.log({
          entityTypeId: 'workflowBinding',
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
          metadata: { error: error.message, stack: error.stack },
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: 'DOMAIN',
        });
      }
      throw error;
    }
  }

  async updateWorkflowBinding(id: string, dto: UpdateWorkflowBindingDto, meta?: any) {
    try {
      const existing = await this.repo.findFirst<WorkflowBinding>(
        "workflowBinding",
        { id, isDeleted: false }
      );
      if (!existing) {
        return ResponseFactory.notFound(ResponseMessages.WORKFLOW_BINDING.NOT_FOUND);
      }

      if (dto.bindingTypeId || dto.bindingId || dto.environmentId) {
        const bindingTypeId = dto.bindingTypeId ?? existing.bindingTypeId;
        const bindingId = dto.bindingId ?? existing.bindingId;

        const bindingType = await this.repo.findFirst<OrchestrationKeyValueStore>(
          "orchestKeyValueStore",
          { id: bindingTypeId, isDeleted: false }
        );
        if (!bindingType) return ResponseFactory.notFound(
          ResponseMessages.WORKFLOW_BINDING.BINDING_TYPE_NOT_FOUND
        );

        await this.bindingValidator.validate(bindingType.code, bindingId);

        if (dto.environmentId) {
          await this.bindingValidator.validate("environment", dto.environmentId);
        }
      }

      // Check duplicates
      const duplicate = await this.repo.findFirst("workflowBinding", {
        workflowStepId: dto.workflowStepId ?? existing.workflowStepId,
        bindingTypeId: dto.bindingTypeId ?? existing.bindingTypeId,
        bindingId: dto.bindingId ?? existing.bindingId,
        environmentId: dto.environmentId ?? existing.environmentId,
        isDeleted: false,
        NOT: { id },
      });
      if (duplicate) return ResponseFactory.conflict(
        ResponseMessages.WORKFLOW_BINDING.ALREADY_EXISTS
      );

      const updated = await this.repo.update<WorkflowBinding, Partial<WorkflowBinding>>(
        "workflowBinding",
        { id },
        { ...dto, updatedBy: meta?.updatedBy }
      );

      await this.auditHelper.log({
        entityTypeId: 'workflowBinding',
        entityId: id,
        actionDesc: "UPDATE",
        sourceService: 'orchestration-svc',
        severity: "INFO",
        fullBeforeData: existing,
        fullAfterData: updated,
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
        performedByName: meta?.username,
        performedBy: meta?.createdBy,
        eventCategory: 'DOMAIN',
      });

      this.logger.info(`WorkflowBinding updated successfully: ${id}`);
      return this.WorkflowBindingResponse(updated);;

    } catch (error) {
      this.logger.error({
        action: "UPDATE_WORKFLOW_BINDING_ERROR",
        error: error.message,
        stack: error.stack,
      });
      await this.auditHelper.log({
        entityTypeId: 'workflowBinding',
        entityId: id,
        actionDesc: "UPDATE",
        sourceService: 'orchestration-svc',
        severity: "ERROR",
        fullBeforeData: null,
        fullAfterData: null,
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


  async deleteWorkflowBinding(ids: string[] | string, meta?: any) {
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

      const existingWorkflowBinding = await this.repo.findAll<WorkflowBinding>(
        "workflowBinding",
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
          { action: "DELETE_WORKFLOW_BINDING_NOT_FOUND", notFoundIds },
          "Some Workflow Binding IDs not found or already deleted"
        );

        return ResponseFactory.notFound(
          `Workflow Binding with IDs ${notFoundIds.join(", ")} not found or already deleted.`
        );
      }

      await this.repo.updateMany(
        "workflowBinding",
        { id: { in: foundIds } },
        {
          isDeleted: true,
          deletedAt: new Date(),
          deletedBy: meta?.createdBy,
        }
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
      });

      this.logger.info(
        { action: "DELETE_WORKFLOW_BINDING_SUCCESS", deletedIds: foundIds },
        `Deleted ${foundIds.length} Workflow Binding successfully`
      );
    } catch (error) {
      this.logger.error(
        {
          action: "DELETE_WORKFLOW_BINDING_ERROR",
          ids,
          error: error.message,
          stack: error.stack,
        },
        "Error occurred while deleting workflow binding"
      );

      await this.auditHelper
        .log({
          entityTypeId: 'workflowBinding',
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

  async listWorkflowBinding(pagination: {
    page?: number;
    limit?: number;
    filters?: Record<string, any>;
    sortBy?: string;
    sortOrder?: "asc" | "desc";
    searchTerm?: string;
    dropdown?: boolean;
  }) {
    try {
      const { page = 1, limit = 10, filters = {}, sortBy = "createdAt", sortOrder = "desc", searchTerm, dropdown = false } = pagination;

      const { where, orderBy, take, skip, select } = buildQueryOptions({
        entityName: "workflowbinding",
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
      const query: any = { where, orderBy };

      if (dropdown) {
        if (select && Object.keys(select).length > 0) query.select = select;
      } else {
        query.include = { workflowStep: true, bindingType: true };
        if (limit > 0) {
          query.take = take;
          query.skip = skip;
        }
      }

      const [items, total] = await Promise.all([
        this.repo.findAll<any>("workflowBinding", query),
        this.repo.count<any>("workflowBinding", where),
      ]);

      const itemsWithBindingData = (
        await Promise.all(
          items.map(async (item) => {
            let bindingData: any = null;
            let environment: any = null;

            if (item.bindingType?.code) {
              try {
                bindingData = await this.bindingValidator.fetch(
                  item.bindingType.code,
                  item.bindingId
                );
              } catch (err) {
                this.logger.error(
                  `Failed to fetch binding data for ${item.bindingType.code} id: ${item.bindingId}`,
                  err
                );
              }
            }

            if (item.environmentId) {
              environment = await safe(
                this.grpc.verify(
                  "api_engine",
                  "GetApiEngineKeyValueStore",
                  { id: item.environmentId },
                  "environment",
                  { returnData: true }
                )
              );
            }

            if (!environment) {
              this.logger.warn(
                {
                  workflowBindingId: item.id,
                  environmentId: item.environmentId,
                },
                "Skipping workflow binding due to missing environment"
              );
              return null; // ✅ IMPORTANT
            }

            return {
              ...item,
              bindingData,
              environment,
            };
          })
        )
      ).filter(
        (item): item is NonNullable<typeof item> => item !== null
      );

      const mappedItems =
        itemsWithBindingData.map((item) =>
          this.WorkflowBindingResponse(item)
        ) ?? [];

      const actualTotal = mappedItems.length;
      return {
        items: mappedItems,
        total: actualTotal,
        page,
        totalPages: Math.ceil(total / (limit || 1)),
        limit,
      };
    } catch (error) {
      this.logger.error(
        {
          action: "LIST_WORKFLOW_BINDING_ERROR",
          error: error.message,
          stack: error.stack,

        },
        "Error occurred while listing workflow binding"
      );

      throw error;
    }
  }


  async getWorkflowBindingData(
    bindingTypeId: string,
    options?: {
      page?: number;
      limit?: number;
      sortBy?: string;
      sortOrder?: 'asc' | 'desc';
      searchTerm?: string;
      dropdown?: boolean;
    }
  ) {
    try {
      const bindingType = await this.repo.findFirst<OrchestrationKeyValueStore>(
        "orchestKeyValueStore",
        { id: bindingTypeId, isDeleted: false }
      );

      if (!bindingType) {
        return ResponseFactory.notFound(
          `BindingType with id ${bindingTypeId} not found`
        );
      }

      const code = bindingType.code;

      const grpcMap: Record<
        string,
        { service: string; method: string; responseKey: string }
      > = {
        API_OPERATION: { service: "api_engine", method: "listApiOperation", responseKey: "apiOperation" },
        INSURER_REGISTRY: { service: "api_engine", method: "ListInsurerRegistries", responseKey: "insurerRegistry" },
        SCHEMA: { service: "api_engine", method: "listSchema", responseKey: "schema" },
      };

      const grpcConfig = grpcMap[code];

      if (!grpcConfig) {
        this.logger.warn(`Unsupported binding type code: ${code}`);
        return { bindingTypeId, code, items: [], total: 0, page: 1, limit: 10, totalPages: 1 };
      }

      const data: any = await this.grpc.verify(
        grpcConfig.service,
        grpcConfig.method,
        {
          page: options?.page,
          limit: options?.limit,
          sortBy: options?.sortBy,
          sortOrder: options?.sortOrder,
          searchTerm: options?.searchTerm,
          dropdown: options?.dropdown,
        },
        grpcConfig.responseKey,
        { returnData: true }
      );

      let items = data?.items ?? data?.[grpcConfig.responseKey] ?? [];
      if (code === "API_OPERATION") {
        items = items.map(({ operationCode, ...rest }: any) => ({
          ...rest,
          name: operationCode,
        }));
      }


      const total = data?.total ?? items.length;
      const page = options?.page ?? 1;
      const limit = options?.limit ?? 10;

      return {
        bindingTypeId,
        code,
        items,
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      };
    } catch (error) {
      this.logger.error({
        action: "GET_WORKFLOW_BINDING_DATA_BY_TYPE_ERROR",
        error: error.message,
        stack: error.stack,
      });
      throw error;
    }
  }



}
