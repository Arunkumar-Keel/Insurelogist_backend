import { Inject, Injectable } from "@nestjs/common";
import { RepositoryService } from "@app/shared/repositories/prisma.respository";
import { PrismaService } from "../prisma/prisma.service";
import { buildQueryOptions } from "@app/shared/utils/query-utils";
import { ResponseFactory } from "@app/shared";
import { WorkflowDictionary } from "./interface/workflow-dicitionary.interface";
import { DynamicGrpcValidationService } from "@app/shared/grpc/validation/dynamic-grpc-validation.service";
import { AuditPublisher } from "@app/shared/audit-log/audit-publisher";
import type { Logger } from "pino";

@Injectable()
export class WorkflowDictionaryService {

  constructor(
    private readonly prisma: PrismaService,
    private readonly repo: RepositoryService,
    private readonly auditHelper: AuditPublisher,
    private readonly grpcValidator: DynamicGrpcValidationService,
    @Inject("LOGGER") private readonly logger: Logger

  ) { }

  private WorkflowDictionaryResponse(item) {
    return {
      id: item?.id,
      code: item?.code,
      name: item?.name,
      description: item?.description,
      version: item?.version,
      gProductId: item?.gProductId,
      iRegistryId: item?.iRegistryId,
      workflowCategoryId: item?.workflowCategoryId,
      steps: item?.steps,
      effectiveFrom: item?.effectiveFrom,
      effectiveTo: item?.effectiveTo,
      isActive: item?.isActive,
      createdBy: item?.createdBy,
      updatedBy: item?.updatedBy,
      createdAt: item?.createdAt,
      updatedAt: item?.updatedAt,
      insurer: item?.insurer ? {
        id: item?.insurer?.id,
        gInsurerId: item?.insurer?.gInsurerId,
        gInsurerName: item?.insurer?.gInsurerName,
      } : null,
      workflowCategory: item?.workflowCategory ? {
        id: item?.workflowCategory?.id,
        keyName: item?.workflowCategory?.keyName,
      } : null,
      gSubProductId: item?.gSubProductId,
      subproduct: item?.subproduct ? {
        id: item?.subproduct?.id,
        keyName: item?.subproduct?.keyName,
      } : null,
      product: item?.product ? {
        id: item?.product?.id,
        keyName: item?.product?.keyName,
      } : null,
      gSubProduct: item?.gSubProduct ? {
        id: item?.gSubProduct?.id,
        keyName: item?.gSubProduct?.keyName,
      } : null,
    }
  }
  async createWorkflowDictionary(data: any, meta?: any) {
    try {
      if (data.gProductId) {
        try {
          await this.grpcValidator.verify(
            'masters',
            'GetGeneralKeyValueStore',
            { id: data.gProductId },
            'general product',
            { returnData: true },
          );
        } catch {
          return ResponseFactory.notFound(
            `General product with id ${data.gProductId} does not exist`,
          );
        }
      }

      if (data.gSubProductId) {
        try {
          await this.grpcValidator.verify(
            'masters',
            'GetGeneralKeyValueStore',
            { id: data.gSubProductId },
            'general subproduct',
            { returnData: true },
          );
        } catch {
          return ResponseFactory.notFound(
            `General subproduct with id ${data.gSubProductId} does not exist`,
          );
        }
      }

      if (data.iRegistryId) {
        try {
          await this.grpcValidator.verify(
            'api_engine',
            'GetInsurerRegistry',
            { id: data.iRegistryId },
            'iRegister',
            { returnData: true },
          );
        } catch {
          return ResponseFactory.notFound(
            `InsurerRegistry with id ${data.iRegistryId} does not exist`,
          );
        }
      }

      if (data.workflowCategoryId) {
        const workflowCategory = await this.repo.findFirst(
          "orchestKeyValueStore",
          {
            id: data.workflowCategoryId,
            isDeleted: false,
          }
        );

        if (!workflowCategory) {
          return ResponseFactory.notFound(
            `Workflow category with id ${data.workflowCategoryId} does not exist`
          );
        }
      }
      const existingWorkflow = await this.repo.findFirst("workflowDictionary", {
        code: data.code,
        gProductId: data.gProductId,
        iRegistryId: data.iRegistryId,
        version: data.version,
        isDeleted: false,
      });

      if (existingWorkflow) {
        return ResponseFactory.conflict(
          `Workflow already exists with code=${data.code}, product=${data.gProductId}, insurer=${data.iRegistryId}, version=${data.version}`
        );
      }
      const workflow = await this.repo.create("workflowDictionary", {
        code: data.code,
        name: data.name,
        gProductId: data.gProductId,
        gSubProductId: data.gSubProductId,
        iRegistryId: data.iRegistryId,
        workflowCategoryId: data.workflowCategoryId,
        description: data.description,
        version: data.version,
        effectiveFrom: data.effectiveFrom ? new Date(data.effectiveFrom) : null,
        effectiveTo: data.effectiveTo ? new Date(data.effectiveTo) : null,
        isActive: data.isActive ?? true,

      });
      await this.auditHelper
        .log({
          entityTypeId: 'workflowDictionary',
          actionDesc: "CREATE",
          sourceService: 'orchestration-svc',
          severity: "ERROR",
          deltaData: workflow,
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

      return this.WorkflowDictionaryResponse(workflow);
    } catch (error) {
      await this.auditHelper
        .log({
          entityTypeId: 'workflowDictionary',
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

  async getWorkflowDictionary(id: string, meta?: any) {
    try {
      const workflow = await this.repo.findActiveById<WorkflowDictionary>(
        'workflowDictionary',

        id,

      );

      if (!workflow) {
        return ResponseFactory.notFound('Workflow dictionary not found');
      }

      let workflowCategory: any = null;
      if (workflow.workflowCategoryId) {
        workflowCategory = await this.repo.findFirst(
          'orchestKeyValueStore',
          { id: workflow.workflowCategoryId, isDeleted: false }
        );

        if (!workflowCategory) {
          return ResponseFactory.notFound('Workflow dictionary not found');

        }
      }

      let productDetails: any = null;
      if (workflow.gProductId) {
        try {
          productDetails = await this.grpcValidator.verify(
            'masters',
            'GetGeneralKeyValueStore',
            { id: workflow.gProductId },
            'product',
            { returnData: true }
          );
        } catch {
          return ResponseFactory.notFound('Workflow dictionary not found');

        }
      }

      let subproductDetails: any = null;
      if (workflow.gSubProductId) {
        try {
          subproductDetails = await this.grpcValidator.verify(
            'masters',
            'GetGeneralKeyValueStore',
            { id: workflow.gSubProductId },
            'subproduct',
            { returnData: true }
          );
        } catch {
          return ResponseFactory.notFound('Workflow dictionary not found');

        }
      }

      let insurerDetails: any = null;
      if (workflow.iRegistryId) {
        try {
          const insurerResponse = await this.grpcValidator.verify(
            'api_engine',
            'GetInsurerRegistry',
            { id: workflow.iRegistryId },
            'iRegister',
            { returnData: true }
          );
          insurerDetails = insurerResponse?.insurerRegistry;

          if (!insurerDetails) {
            return ResponseFactory.notFound('Workflow dictionary not found');

          }
        } catch {
          return ResponseFactory.notFound('Workflow dictionary not found');

        }
      }
      if (meta?.authorization) {
        await this.auditHelper.log({
          entityTypeId: 'workflowDictionary',
          entityId: id,
          actionDesc: "VIEW",
          sourceService: 'orchestration-svc',
          severity: "INFO",
          deltaData: {
            ...workflow,
            product: productDetails,
            subproduct: subproductDetails,
            insurer: insurerDetails,
            workflowCategory,
          },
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
      let result = {
        ...workflow,
        product: productDetails,
        subproduct: subproductDetails,
        insurer: insurerDetails,
        workflowCategory,
      };
      return this.WorkflowDictionaryResponse(result)
    } catch (error) {
      if (meta?.authorization) {
        await this.auditHelper.log({
          entityTypeId: 'workflowDictionary',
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


  async updateWorkflowDictionary(id: string, dto: any, meta?: any) {
    try {
      const workflow = await this.repo.findFirst<WorkflowDictionary>(
        "workflowDictionary",
        {
          id,
          isDeleted: false,
        }
      );

      if (!workflow) {
        return ResponseFactory.notFound("Workflow dictionary not found");
      }


      if (dto.workflowCategoryId !== undefined) {
        const category = await this.repo.findFirst(
          'orchestKeyValueStore',
          {
            id: dto.workflowCategoryId,
            isDeleted: false,
          },
        );

        if (!category) {
          return ResponseFactory.notFound(
            `Workflow category with id ${dto.workflowCategoryId} does not exist`,
          );
        }
      }

      if (dto.gProductId !== undefined) {
        try {
          await this.grpcValidator.verify(
            "masters",
            "GetGeneralKeyValueStore",
            { id: dto.gProductId },
            "general product",
            { returnData: true }
          );
        } catch {
          return ResponseFactory.notFound(
            `General product with id ${dto.gProductId} does not exist`,
          );
        }
      }
      if (dto.gSubProductId !== undefined) {
        try {
          await this.grpcValidator.verify(
            'masters',
            'GetGeneralKeyValueStore',
            { id: dto.gSubProductId },
            'general product',
            { returnData: true },
          );
        } catch {
          return ResponseFactory.notFound(
            `General sub product with id ${dto.gSubProductId} does not exist`,
          );
        }
      }
      if (dto.iRegistryId !== undefined) {
        try {
          await this.grpcValidator.verify(
            "api_engine",
            "GetInsurerRegistry",
            { id: dto.iRegistryId },
            "iRegister",
            { returnData: true }
          );
        } catch {
          return ResponseFactory.notFound(
            `Insurer registry with id ${dto.iRegistryId} does not exist`,
          );
        }
      }


      const checkCode = dto.code ?? workflow.code;
      const checkProduct = dto.gProductId ?? workflow.gProductId;
      const checkRegistry = dto.iRegistryId ?? workflow.iRegistryId;
      const checkVersion = dto.version ?? workflow.version;

      if (
        dto.code !== undefined ||
        dto.gProductId !== undefined ||
        dto.iRegistryId !== undefined ||
        dto.version !== undefined
      ) {
        const existing = await this.repo.findFirst("workflowDictionary", {
          code: checkCode,
          gProductId: checkProduct,
          iRegistryId: checkRegistry,
          version: checkVersion,
          isDeleted: false,
          NOT: { id },
        });

        if (existing) {
          return ResponseFactory.conflict(
            "Workflow dictionary already exists with same code, product, insurer and version"
          );
        }
      }

      const updateData: any = {};

      if (dto.code !== undefined) updateData.code = dto.code;
      if (dto.name !== undefined) updateData.name = dto.name;
      if (dto.gProductId !== undefined) updateData.gProductId = dto.gProductId;
      if (dto.gSubProductId !== undefined) updateData.gSubProductId = dto.gSubProductId;
      if (dto.iRegistryId !== undefined) updateData.iRegistryId = dto.iRegistryId;
      if (dto.workflowCategoryId !== undefined)
        updateData.workflowCategoryId = dto.workflowCategoryId;
      if (dto.description !== undefined) updateData.description = dto.description;
      if (dto.version !== undefined) updateData.version = dto.version;
      if (dto.effectiveFrom !== undefined)
        updateData.effectiveFrom = new Date(dto.effectiveFrom);
      if (dto.effectiveTo !== undefined)
        updateData.effectiveTo = new Date(dto.effectiveTo);
      if (dto.isActive !== undefined) updateData.isActive = dto.isActive;
      if (dto.updatedBy !== undefined) updateData.updatedBy = dto.updatedBy;
      await this.auditHelper.log({
        entityTypeId: 'workflowDictionary',
        entityId: id,
        actionDesc: "UPDATE",
        sourceService: 'orchestration-svc',
        severity: "INFO",
        fullAfterData: updateData,
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
        performedByName: meta?.username,
        performedBy: meta?.createdBy,
        eventCategory: 'DOMAIN',
      }).catch((err) =>
        this.logger.error({ action: "AUDIT_LOG_FAILED", error: err.message })
      );
      let result = await this.repo.update("workflowDictionary", { id }, updateData);
      return this.WorkflowDictionaryResponse(result)
    } catch (error) {
      await this.auditHelper.log({
        entityTypeId: 'workflowDictionary',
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
      }).catch((err) =>
        this.logger.error({ action: "AUDIT_LOG_FAILED", error: err.message })
      );

      throw error
    }
  }

  async listWorkflowDictionaries(payload: any) {
    try {
      const {
        page = 1,
        limit = 10,
        filters = {},
        sortBy = 'createdAt',
        sortOrder = 'desc',
        searchTerm,
        dropdown = false,
      } = payload;

      const queryOptions = buildQueryOptions({
        entityName: 'workflowDictionary',
        filters: { ...filters, isDeleted: false },
        searchTerm,
        sortBy,
        sortOrder,
        page,
        limit,
        dropdown,
        deletedField: 'isDeleted',
      });

      const { dropdown: _unused, ...repoQuery } = queryOptions;

      const query: any = {
        where: repoQuery.where,
        orderBy: repoQuery.orderBy,
        include: {
          workflowCategory: true,
        },
      };

      const disablePagination = !page || !limit || limit <= 0;
      if (!dropdown && !disablePagination) {
        query.take = repoQuery.take;
        query.skip = repoQuery.skip;
      }

      const workflows = await this.repo.findAll<any>(
        'workflowDictionary',
        query
      );
      const validItems = (
        await Promise.all(
          workflows.map(async (workflow: any) => {
            if (workflow.workflowCategoryId && !workflow.workflowCategory) {
              return null;
            }


            let product: any = null;
            let subproduct: any = null;
            let insurer: any = null;
            try {
              if (workflow.gProductId) {
                product = await this.grpcValidator.verify(
                  "masters",
                  "GetGeneralKeyValueStore",
                  { id: workflow.gProductId },
                  'product',
                  { returnData: true }
                );
              }

              if (workflow.gSubProductId) {
                subproduct = await this.grpcValidator.verify(
                  "masters",
                  "GetGeneralKeyValueStore",
                  { id: workflow.gSubProductId },
                  'product',
                  { returnData: true }
                );
              }

              if (workflow.iRegistryId) {
                const insurerResp = await this.grpcValidator.verify(
                  "api_engine",
                  "GetInsurerRegistry",
                  { id: workflow.iRegistryId },
                  'iRegister',
                  { returnData: true }
                );
                insurer = insurerResp?.insurerRegistry || null;
              }
            } catch {
              return null;
            }

            if (
              (workflow.gProductId && !product) ||
              (workflow.gSubProductId && !subproduct) ||
              (workflow.iRegistryId && !insurer)
            ) {
              return null;
            }

            if (dropdown) {
              return {
                id: workflow.id,
                code: workflow.code,
                name: workflow.name,
              };
            }

            return {
              id: workflow.id,
              code: workflow.code,
              name: workflow.name,
              description: workflow.description,
              version: workflow.version,
              gProductId: workflow.gProductId,
              gSubProductId: workflow.gSubProductId,
              iRegistryId: workflow.iRegistryId,
              workflowCategoryId: workflow.workflowCategoryId,
              effectiveFrom: workflow.effectiveFrom,
              effectiveTo: workflow.effectiveTo,
              isActive: workflow.isActive,
              createdAt: workflow.createdAt,
              workflowCategory: workflow.workflowCategory
                ? {
                  id: workflow.workflowCategory.id,
                  keyName: workflow.workflowCategory.keyName,
                }
                : null,

              product: product
                ? { id: product?.id, keyName: product?.keyName }
                : null,
              subproduct: subproduct
                ? { id: subproduct?.id, keyName: subproduct?.keyName }
                : null,
              insurer: insurer
                ? {
                  id: insurer?.id,
                  gInsurerId: insurer?.gInsurerId,
                  gInsurerName: insurer?.gInsurerName,
                }
                : null,
            };
          })
        )
      ).filter(Boolean);
      const total = validItems.length;
      return {
        items: validItems,
        total,
        page,
        limit,
        totalPages: limit && limit > 0 ? Math.ceil(total / limit) : 1,
      };
    } catch (error) {
      this.logger.error(
        {
          action: "LIST_WORKFLOW_DICTIONARY_ERROR",
          error: error.message,
          stack: error.stack,

        },
        "Error occurred while listing workflow dictionary"
      );

      throw error;
    }
  }

  async deleteWorkflowDictionaries(ids: string[] | string, meta?: any) {
    try {
      const idArray = Array.isArray(ids)
        ? ids.filter(Boolean)
        : ids
          .split(",")
          .map((id) => id.trim())
          .filter(Boolean);

      if (idArray.length === 0) {
        return ResponseFactory.validationError([
          {
            code: "INVALID_ARGUMENT",
            message: "No valid IDs provided for deletion",
          },
        ]);
      }

      const existing = await this.repo.findAll<WorkflowDictionary>(
        "workflowDictionary",
        {
          where: { id: { in: idArray }, isDeleted: false },
        }
      );

      const foundIds = existing.map((w) => w.id);
      const notFoundIds = idArray.filter((id) => !foundIds.includes(id));

      if (notFoundIds.length > 0) {
        return ResponseFactory.notFound(
          `Workflow dictionaries with IDs ${notFoundIds.join(", ")} not found or already deleted`
        );
      }

      await this.repo.updateMany(
        "workflowDictionary",
        { id: { in: foundIds } },
        {
          isDeleted: true,
          deletedAt: new Date(),
        }
      );
      await this.auditHelper
        .log({
          entityTypeId: 'workflowDictionary',
          entityId: Array.isArray(ids) ? ids.join(",") : ids,
          actionDesc: "DELETE",
          sourceService: 'orchestration-svc',
          severity: "ERROR",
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

      return ResponseFactory.success({
        deleted_count: foundIds.length,
        deleted_ids: foundIds,
      });
    } catch (error) {
      await this.auditHelper
        .log({
          entityTypeId: 'workflowDictionary',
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

  async getWorkFlowDefinition(data: any) {
    const workflowDefinition = await this.repo.findFirst("workflowDictionary", {
      where: {
        insurerRegistry: {
          gInsurerId: data.insurerId,
        },
        gProductId: data.productType,
        code: data.workFlowCode,
        isActive: true,
        isDeleted: false,
      },
      include: {
        steps: {
          orderBy: { stepOrder: "asc" },
          include: {
            stepType: true,
          },
        },
      },
    });
    return this.WorkflowDictionaryResponse(workflowDefinition);
  }


}
