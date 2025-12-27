import { Injectable } from "@nestjs/common";
import { RepositoryService } from "@app/shared/repositories/prisma.respository";
import { PrismaService } from "../prisma/prisma.service";
import { buildQueryOptions } from "@app/shared/utils/query-utils";
import { ResponseFactory } from "@app/shared";
import { WorkflowDictionary } from "./interface/workflow-dicitionary.interface";
import { DynamicGrpcValidationService } from "@app/shared/grpc/validation/dynamic-grpc-validation.service";

@Injectable()
export class WorkflowDictionaryService {
  private readonly repo: RepositoryService;

  constructor(
    private readonly prisma: PrismaService,
    private readonly grpcValidator: DynamicGrpcValidationService
  ) {
    this.repo = new RepositoryService(prisma);
  }

  async createWorkflowDictionary(data: any) {
    await this.grpcValidator.verify(
      "masters",
      "GetGeneralKeyValueStore",
      { id: data.gProductId },
      "general product",
      { returnData: true }
    );
    await this.grpcValidator.verify(
      "api_engine",
      "GetInsurerRegistry",
      { id: data.iRegistryId },
      "iRegister",
      { returnData: true }
    );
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
      iRegistryId: data.iRegistryId,
      workflowCategoryId: data.workflowCategoryId,
      description: data.description,
      version: data.version,
      effectiveFrom: data.effectiveFrom ? new Date(data.effectiveFrom) : null,
      effectiveTo: data.effectiveTo ? new Date(data.effectiveTo) : null,
      isActive: data.isActive ?? true,
      createdBy: data.created_by,
    });

    return workflow;
  }

  async getWorkflowDictionary(id: string) {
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

    const workflowCategory = workflow.workflowCategoryId
      ? await this.repo.findFirst<any>("orchestKeyValueStore", {
          id: workflow.workflowCategoryId,
          isDeleted: false,
        })
      : null;

    const productDetails = workflow.gProductId
      ? await this.grpcValidator.verify(
          "masters",
          "GetGeneralKeyValueStore",
          { id: workflow.gProductId },
          "product",
          { returnData: true }
        )
      : null;
    const subproductDetails = workflow.gSubProductId
      ? await this.grpcValidator.verify(
          "masters",
          "GetGeneralKeyValueStore",
          { id: workflow.gSubProductId },
          "product",
          { returnData: true }
        )
      : null;

    const insurerResponse = workflow.iRegistryId
      ? await this.grpcValidator.verify(
          "api_engine",
          "GetInsurerRegistry",
          { id: workflow.iRegistryId },
          "iRegister",
          { returnData: true }
        )
      : null;

    const insurerDetails = insurerResponse?.insurerRegistry ?? null;

    const result = {
      ...workflow,
      product: productDetails,
      insurer: insurerDetails,
      subproduct: subproductDetails,
      workflowCategory,
    };

    return result;
  }

  async updateWorkflowDictionary(id: string, dto: any) {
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
      const category = await this.repo.findFirst("orchestKeyValueStore", {
        id: dto.workflowCategoryId,
        isDeleted: false,
      });

      if (!category) {
        return ResponseFactory.notFound(
          `Workflow category with id ${dto.workflowCategoryId} does not exist`
        );
      }
    }

    if (dto.gProductId !== undefined) {
      await this.grpcValidator.verify(
        "masters",
        "GetGeneralKeyValueStore",
        { id: dto.gProductId },
        "general product",
        { returnData: true }
      );
    }

    if (dto.iRegistryId !== undefined) {
      await this.grpcValidator.verify(
        "api_engine",
        "GetInsurerRegistry",
        { id: dto.iRegistryId },
        "iRegister",
        { returnData: true }
      );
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

    return await this.repo.update("workflowDictionary", { id }, updateData);
  }

  async listWorkflowDictionaries(payload: any) {
    const {
      page = 1,
      limit = 10,
      filters = {},
      sortBy = "createdAt",
      sortOrder = "desc",
      searchTerm,
      dropdown = false,
    } = payload;
    const filterMapping: any = { isDeleted: false };
    if (filters.code) filterMapping.code = filters.code;
    if (filters.gProductId) filterMapping.gProductId = filters.gProductId;
    if (filters.iRegistryId) filterMapping.iRegistryId = filters.iRegistryId;
    if (filters.workflowCategoryId)
      filterMapping.workflowCategoryId = filters.workflowCategoryId;
    if (filters.version) filterMapping.version = filters.version;
    if (filters.isActive !== undefined)
      filterMapping.isActive = filters.isActive === "true";

    const { where, orderBy, take, skip } = buildQueryOptions({
      entityName: "workflowDictionary",
      filters: filterMapping,
      searchTerm,
      sortBy,
      sortOrder,
      page,
      limit,
      dropdown,
      deletedField: "isDeleted",
    });

    const query: any = {
      where,
      orderBy,
      include: { workflowCategory: true },
    };
    const queryOptions = buildQueryOptions({
      entityName: "workflowdictionary",
      filters: { ...filters, isDeleted: false },
      searchTerm,
      sortBy,
      sortOrder,
      page,
      limit,
      dropdown,
      deletedField: "isDeleted",
    });

    const { dropdown: _unused, ...repoQuery } = queryOptions;

    // Select fields for non-dropdown queries
    const selectFields =
      repoQuery.select && Object.keys(repoQuery.select).length > 0
        ? repoQuery.select
        : {
            id: true,
            code: true,
            name: true,
            description: true,
            version: true,
            isActive: true,
            createdAt: true,
            effectiveFrom: true,
            effectiveTo: true,
            workflowCategoryId: true,
            workflowCategory: true,
            gProductId: true,
            gSubProductId: true,
            iRegistryId: true,
          };

    // Fetch data and count in a transaction
    const [workflows, total] = await this.repo.runInTransaction(async () => [
      await this.repo.findAll("workflowDictionary", {
        where: repoQuery.where,
        skip: repoQuery.skip,
        take: repoQuery.take,
        orderBy: repoQuery.orderBy,
        select: selectFields,
      }),
      await this.repo.count("workflowDictionary", repoQuery.where),
    ]);

    if (!dropdown) {
      if (take) query.take = take;
      if (skip) query.skip = skip;
    }

    if (!Array.isArray(workflows)) {
      return { items: [], total: 0, page, totalPages: 0, limit };
    }

    const items = await Promise.all(
      workflows.map(async (workflow: any) => {
        let product: any = null;
        let subproduct: any = null;
        let insurer: any = null;

        if (workflow.gProductId) {
          try {
            product = await this.grpcValidator.verify(
              "masters",
              "GetGeneralKeyValueStore",
              { id: workflow.gProductId },
              "product",
              { returnData: true }
            );
          } catch (_) {}
        }

        if (workflow.gSubProductId) {
          try {
            subproduct = await this.grpcValidator.verify(
              "masters",
              "GetGeneralKeyValueStore",
              { id: workflow.gSubProductId },
              "product",
              { returnData: true }
            );
          } catch (_) {}
        }

        if (workflow.iRegistryId) {
          try {
            const insurerResp = await this.grpcValidator.verify(
              "api_engine",
              "GetInsurerRegistry",
              { id: workflow.iRegistryId },
              "iRegister",
              { returnData: true }
            );
            insurer = insurerResp?.insurerRegistry ?? null;
          } catch (_) {}
        }
        return {
          id: workflow.id,
          code: workflow.code,
          name: workflow.name,
          description: workflow.description,
          gProductId: workflow.gProductId,
          iRegistryId: workflow.iRegistryId,
          workflowCategoryId: workflow.workflowCategoryId,
          effectiveFrom: workflow.effectiveFrom,
          effectiveTo: workflow.effectiveTo,
          version: workflow.version,
          isActive: workflow.isActive,
          createdAt: workflow.createdAt,
          workflowCategory: workflow.workflowCategory ?? null,

          product: product
            ? { id: product.id, keyName: product.keyName }
            : null,

          subproduct: subproduct
            ? { id: subproduct.id, keyName: subproduct.keyName }
            : null,

          insurer: insurer
            ? {
                id: insurer.id,
                gInsurerId: insurer.gInsurerId,
                gInsurerName: insurer.gInsurerName,
              }
            : null,
        };
      })
    );

    return {
      items,
      total,
      page: page ?? 1,
      limit: limit ?? 10,
      totalPages: limit && limit > 0 ? Math.ceil(total / limit) : 1,
    };
  }

  async deleteWorkflowDictionaries(ids: string[] | string) {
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

      return ResponseFactory.success({
        deleted_count: foundIds.length,
        deleted_ids: foundIds,
      });
    } catch (error) {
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
    return workflowDefinition;
  }

  private toResponse(workflow: any, gProductName?: string | null) {
    return {
      id: workflow.id,
      code: workflow.code,
      name: workflow.name,
      gProductId: workflow.gProductId,
      gProductName: gProductName || null,
      iRegistryId: workflow.iRegistryId,
      workflowCategoryId: workflow.workflowCategoryId,
      description: workflow.description,
      version: workflow.version,
      effective_from: workflow.effectiveFrom?.toISOString(),
      effective_to: workflow.effectiveTo?.toISOString(),
      is_active: workflow.isActive,
      created_at: workflow.createdAt.toISOString(),
      updated_at: workflow.updatedAt.toISOString(),
    };
  }

  private transformToProtoFormat(workflow: any): any {
    return {
      id: workflow.id,
      code: workflow.code,
      name: workflow.name,
      g_product_id: workflow.gProductId,
      i_registry_id: workflow.iRegistryId,
      workflow_category_id: workflow.workflowCategoryId || "",
      description: workflow.description || "",
      version: workflow.version,
      effective_from: workflow.effectiveFrom?.toISOString() || "",
      effective_to: workflow.effectiveTo?.toISOString() || "",
      is_active: workflow.isActive,
      is_deleted: workflow.isDeleted,
      created_by: workflow.createdBy || "",
      updated_by: workflow.updatedBy || "",
      deleted_by: workflow.deletedBy || "",
      created_at: workflow.createdAt?.toISOString() || "",
      updated_at: workflow.updatedAt?.toISOString() || "",
      deleted_at: workflow.deletedAt?.toISOString() || "",
      steps:
        workflow.steps?.map((step: any) =>
          this.transformStepToProtoFormat(step)
        ) || [],
    };
  }

  /**
   * Transform workflow step to Proto format
   */
  private transformStepToProtoFormat(step: any): any {
    return {
      id: step.id,
      workflow_dictionary_id: step.workflowDictionaryId,
      step_code: step.stepCode,
      step_name: step.stepName,
      step_type_id: step.stepTypeId,
      step_order: step.stepOrder,
      is_parallel: step.isParallel || false,
      is_optional: step.isOptional || false,
      config: step.config ? JSON.stringify(step.config) : "",
      schema_id: step.schemaId || "",
      is_active: step.isActive,
      is_deleted: step.isDeleted,
      created_by: step.createdBy || "",
      updated_by: step.updatedBy || "",
      deleted_by: step.deletedBy || "",
      created_at: step.createdAt?.toISOString() || "",
      updated_at: step.updatedAt?.toISOString() || "",
      deleted_at: step.deletedAt?.toISOString() || "",
      step_type: step.stepType
        ? {
            id: step.stepType.id,
            category_id: step.stepType.categoryId,
            key_name: step.stepType.keyName,
            parent_key_id: step.stepType.parentKeyId || "",
            metadata: step.stepType.metadata
              ? JSON.stringify(step.stepType.metadata)
              : "",
            is_active: step.stepType.isActive,
            is_deleted: step.stepType.isDeleted,
            created_at: step.stepType.createdAt?.toISOString() || "",
            updated_at: step.stepType.updatedAt?.toISOString() || "",
          }
        : null,
    };
  }
}
