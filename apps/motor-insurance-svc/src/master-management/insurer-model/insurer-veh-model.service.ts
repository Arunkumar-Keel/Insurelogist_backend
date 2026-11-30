import { Injectable, Logger } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import {
  CreateInsurerModelDto,
  UpdateInsurerModelDto,
} from "../model/dtos/insurer-veh-model.dto";
import { RepositoryService } from "@app/shared/repositories/prisma.respository";
import { ResponseFactory } from "@app/shared";
import { DynamicGrpcValidationService } from "@app/shared/grpc/validation/dynamic-grpc-validation.service";
import { AuditPublisher } from "@app/shared/audit-log/audit-publisher";

@Injectable()
export class InsurerModelService {
  private readonly logger = new Logger(InsurerModelService.name);
  private readonly MAX_BATCH_SIZE = 50;

  constructor(
    private readonly prisma: PrismaService,
    private readonly repo: RepositoryService,

    private readonly grpcValidator: DynamicGrpcValidationService,
    private readonly auditHelper: AuditPublisher,

  ) {
  }

  private async fetchInsurersInBatch(ids: string[]): Promise<Map<string, any>> {
    if (ids.length === 0) return new Map();

    const uniqueIds = [...new Set(ids)];
    const insurerMap = new Map<string, any>();

    const batches = this.chunkArray(uniqueIds, this.MAX_BATCH_SIZE);

    for (const batch of batches) {
      const results = await Promise.allSettled(
        batch.map((id) =>
          this.grpcValidator.verify(
            "masters",
            "GetInsurer",
            { id },
            "insurer master",
            { returnData: true }
          )
        )
      );

      results.forEach((result, index) => {
        const id = batch[index];
        if (result.status === "fulfilled" && result.value) {
          insurerMap.set(id, result.value);
        } else {
          this.logger.warn(`Failed to fetch insurer ${id}`);
          insurerMap.set(id, null);
        }
      });
    }

    return insurerMap;
  }

  private async fetchModelsInBatch(ids: string[]): Promise<Map<string, any>> {
    if (ids.length === 0) return new Map();

    const uniqueIds = [...new Set(ids)];
    const modelMap = new Map<string, any>();

    const batches = this.chunkArray(uniqueIds, this.MAX_BATCH_SIZE);

    for (const batch of batches) {
      const results = await Promise.allSettled(
        batch.map((id) =>
          this.grpcValidator.verify(
            "masters",
            "GetModel",
            { id },
            "motor model",
            { returnData: true }
          )
        )
      );

      results.forEach((result, index) => {
        const id = batch[index];
        if (result.status === "fulfilled" && result.value) {
          modelMap.set(id, result.value);
        } else {
          this.logger.warn(`Failed to fetch model ${id}`);
          modelMap.set(id, null);
        }
      });
    }

    return modelMap;
  }

  private async fetchInsurerMakesInBatch(
    ids: string[]
  ): Promise<Map<string, any>> {
    if (ids.length === 0) return new Map();

    const uniqueIds = [...new Set(ids)];
    const makes: any = await this.repo.findAll("insurerMake", {
      where: { id: { in: uniqueIds } },
      select: { id: true, name: true },
    });

    return new Map(makes.map((make) => [make.id, make]));
  }

  // ============================================================================
  // ENRICHMENT HELPER
  // ============================================================================

  private async enrichItemsWithNames(items: any[]): Promise<any[]> {
    if (items.length === 0) return [];

    const insurerIds = [
      ...new Set(items.map((i) => i.gInsurerId).filter(Boolean)),
    ];
    const modelIds = [...new Set(items.map((i) => i.mModelId).filter(Boolean))];
    const makeIds = [...new Set(items.map((i) => i.iMakeId).filter(Boolean))];

    const [insurerMap, modelMap, makeMap] = await Promise.all([
      this.fetchInsurersInBatch(insurerIds),
      this.fetchModelsInBatch(modelIds),
      this.fetchInsurerMakesInBatch(makeIds),
    ]);

    return items.map((item) => ({
      ...item,
      gInsurerName: insurerMap.get(item.gInsurerId)?.companyName || null,
      mModelName: modelMap.get(item.mModelId)?.name || null,
      iMakeName: makeMap.get(item.iMakeId)?.name || null,
    }));
  }

  // ============================================================================
  // VALIDATION HELPERS
  // ============================================================================

  private async validateRelatedEntities(
    dto: CreateInsurerModelDto | UpdateInsurerModelDto
  ) {
    const [insurer, motorModel, insurerMake] = await Promise.all([
      this.grpcValidator.verify(
        "masters",
        "GetInsurer",
        { id: dto.gInsurerId },
        "insurer master",
        { returnData: true }
      ),
      this.grpcValidator.verify(
        "masters",
        "GetModel",
        { id: dto.mModelId },
        "motor model",
        { returnData: true }
      ),
      this.prisma.insurerMake.findFirst({
        where: { id: dto.iMakeId },
      }),
    ]);

    if (!insurerMake) {
      throw ResponseFactory.notFound(`Insurer make does not exist`);
    }

    return { insurer, motorModel, insurerMake };
  }

  // ============================================================================
  // UTILITY FUNCTIONS
  // ============================================================================

  private chunkArray<T>(array: T[], size: number): T[][] {
    const chunks: T[][] = [];
    for (let i = 0; i < array.length; i += size) {
      chunks.push(array.slice(i, i + size));
    }
    return chunks;
  }

 async createModel(dto: CreateInsurerModelDto, meta?: any) {
  try {
    const { insurer, motorModel, insurerMake } =
      await this.validateRelatedEntities(dto);

    const existing = await this.repo.findFirst("insurerModel", {
      gInsurerId: dto.gInsurerId,
      mModelId: dto.mModelId,
      isDeleted: false,
    });

    if (existing) {
      throw ResponseFactory.conflict(
        "Insurer model already exists for this insurer and motor model"
      );
    }

    const createData = {
      gInsurerId: dto.gInsurerId,
      mModelId: dto.mModelId,
      iMakeId: dto.iMakeId,
      code: dto.code,
      name: dto.name,
      isActive: dto.isActive,
      createdBy: meta?.createdBy ?? null,
    };

    const created = await this.repo.create("insurerModel", createData) as any;

    await this.auditHelper.log({
      entityTypeId: 'insurerModel',
      entityId: created.id,
      actionDesc: "CREATE",
      sourceService: "motor-insurance-svc",
      severity: "INFO",
      deltaData: {
        ...created,
        gInsurerName: insurer.companyName || null,
        mModelName: motorModel.name || null,
        iMakeName: insurerMake.name || null,
      },
      requestId: meta?.requestId,
      correlationId: meta?.correlationId,
      ipAddress: meta?.ipAddress,
      userAgent: meta?.userAgent,
      performedByName: meta?.username,
      performedBy: meta?.createdBy,
      eventCategory: 'DOMAIN',
    }).catch(err => this.logger.error("Audit log failed", err));

    return {
      ...created,
      gInsurerName: insurer.companyName || null,
      mModelName: motorModel.name || null,
      iMakeName: insurerMake.name || null,
    };

  } catch (error) {
    await this.auditHelper.log({
      entityTypeId: 'insurerModel',
      actionDesc: "CREATE",
      sourceService: "motor-insurance-svc",
      severity: "ERROR",
      metadata: { error: error.message, stack: error.stack },
      requestId: meta?.requestId,
      correlationId: meta?.correlationId,
      ipAddress: meta?.ipAddress,
      userAgent: meta?.userAgent,
      performedByName: meta?.username,
      performedBy: meta?.createdBy,
      eventCategory: 'DOMAIN',
    }).catch(err => this.logger.error("Audit log failed", err));

    throw error; 
  }
}


  async getModel(id: string, meta?: any) {
    try {
      const model = await this.repo.findActiveById("insurerModel", id);
      if (!model)
        ResponseFactory.notFound(`Insurer Model with ID ${id} not found`);

      const [enrichedModel] = await this.enrichItemsWithNames([model]);
      if (!enrichedModel.gInsurerName || !enrichedModel.mModelName) {
        return ResponseFactory.notFound(`Insurer Model with ID ${id} not found`);
      }
      if (meta?.authorization) {
        await this.auditHelper.log({
          entityTypeId: 'insurerModel',
          entityId: id,
          actionDesc: "VIEW",
          sourceService: "motor-insurance-svc",
          severity: "INFO",
          deltaData: enrichedModel,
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
      return enrichedModel;
    } catch (error) {
      if (meta?.authorization) {
        await this.auditHelper.log({
          entityTypeId: 'insurerModel',
          entityId: id,
          actionDesc: "VIEW",
          sourceService: "motor-insurance-svc",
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
          .catch((err) => console.error("Audit log failed", err));
      }
      throw error
    }
  }

  async getByInsurerAndModelId(gInsurerId: string, modelId: string) {
  try {
    const model = await this.repo.findFirst("insurerModel", { gInsurerId, mModelId: modelId });
    if (!model) {
      return ResponseFactory.notFound(`Insurer Model with ID ${modelId} not found`);
    }

    // Enrich the model with names
    const [enrichedModel] = await this.enrichItemsWithNames([model]);

    if (!enrichedModel?.gInsurerName || !enrichedModel?.mModelName) {
      return ResponseFactory.notFound(`Enriched Insurer Model with ID ${modelId} not found`);
    }

    return enrichedModel;

  } catch (error) {
    throw error;
  }
}


  async listModel(filters: {
    page: number;
    limit: number;
    searchTerm?: string;
    sortBy?: string;
    sortOrder?: "asc" | "desc";
    isActive?: boolean;
    isDeleted?: boolean;
    dropdown?: boolean;
    gInsurerId?: string;
  }) {
    try {
      const {
        page,
        limit,
        searchTerm,
        sortBy = "createdAt",
        sortOrder = "desc",
        isActive,
        isDeleted = false,
        dropdown = false,
        gInsurerId,
      } = filters;

      const validatedPage = Math.max(1, page || 1);
      const validatedLimit = Math.max(1, limit || 10);
      const skip = (validatedPage - 1) * validatedLimit;

      const allowedSortFields = ["name", "createdAt", "updatedAt"];
      const orderField = allowedSortFields.includes(sortBy)
        ? sortBy
        : "createdAt";
      const orderDirection = sortOrder === "asc" ? "asc" : "desc";

      const where: any = { isDeleted };
      if (isActive === false) {
        where.isActive = false;
      } else {
        where.isActive = true;
      }
      if (gInsurerId) where.gInsurerId = gInsurerId;

      if (searchTerm) {
        where.OR = [
          { name: { contains: searchTerm, mode: "insensitive" } },
          { code: { contains: searchTerm, mode: "insensitive" } },
        ];
      }

      // ========== DROPDOWN MODE ==========
      if (dropdown) {
        const items = await this.repo.findAll("insurerModel", {
          where,
          orderBy: { [orderField]: orderDirection },
          take: 50,
          select: {
            id: true,
            name: true,
            gInsurerId: true,
            mModelId: true,
            iMakeId: true,
          },
        });

        // Validate and filter dropdown items
        const processedItems = (
          await Promise.all(
            items.map(async (item: any) => {
              try {
                const [insurer, model, make] = await Promise.all([
                  this.grpcValidator.verify(
                    "masters",
                    "GetInsurer",
                    { id: item.gInsurerId },
                    "insurer master",
                    { returnData: true }
                  ).catch(() => null),
                  this.grpcValidator.verify(
                    "masters",
                    "GetModel",
                    { id: item.mModelId },
                    "motor model",
                    { returnData: true }
                  ).catch(() => null),
                  item.iMakeId
                    ? this.repo.findFirst("insurerMake", {
                      id: item.iMakeId,
                      isDeleted: false,
                    })
                    : null,
                ]);

                // Check essential dependencies
                if (!insurer || !model) {
                  this.logger.debug(
                    {
                      action: "SKIP_MODEL_DROPDOWN",
                      modelId: item.id,
                      hasInsurer: !!insurer,
                      hasModel: !!model,
                    },
                    "Skipping model with missing essential dependencies"
                  );
                  return null;
                }

                // Check make if exists
                if (item.iMakeId && !make) {
                  this.logger.debug(
                    {
                      action: "SKIP_MODEL_DROPDOWN",
                      modelId: item.id,
                      reason: "missing_make",
                    },
                    "Skipping model with missing make"
                  );
                  return null;
                }

                return { id: item.id, name: item.name };
              } catch (error: any) {
                this.logger.debug(
                  {
                    action: "SKIP_MODEL_DROPDOWN_ERROR",
                    modelId: item.id,
                    error: error.message,
                  },
                  "Skipping model due to validation error"
                );
                return null;
              }
            })
          )
        ).filter(Boolean);

        return {
          items: processedItems,
          totalItems: processedItems.length,
          totalPages: 0,
          currentPage: 0,
        };
      }

      // ========== NON-DROPDOWN MODE ==========
      // Fetch all items first
      const allItems = await this.repo.findAll("insurerModel", {
        where,
        orderBy: { [orderField]: orderDirection },
      });

      // Enrich and filter ALL items
      const allEnrichedItems = await this.enrichItemsWithNames(allItems);

      // Filter out items with missing essential data
      const filteredItems = allEnrichedItems.filter(item =>
        item.gInsurerName && item.mModelName
      );

      // Apply pagination on filtered items
      const totalItems = filteredItems.length;
      const startIndex = skip;
      const endIndex = skip + validatedLimit;
      const paginatedItems = filteredItems.slice(startIndex, endIndex);

      return {
        items: paginatedItems,
        totalItems,
        totalPages: Math.ceil(totalItems / validatedLimit),
        currentPage: validatedPage,
      };
    } catch (error) {
      this.logger.error(
        {
          action: "LIST_INSURER_MODEL_ERROR",
          error: error.message,
          stack: error.stack,
          filters,

        },
        "Error occurred while listing insurer model"
      );

      throw error;
    }
  }

  async updateModel(id: string, dto: UpdateInsurerModelDto, meta?: any) {
    const existing = await this.repo.findUnique("insurerModel", {
      where: { id },
    });
    if (!existing)
      throw ResponseFactory.notFound(`Insurer Model with ID ${id} not found`);

    try {
      const { insurer, motorModel, insurerMake } =
        await this.validateRelatedEntities(dto);

      const updated = await this.repo.update("insurerModel", { id }, dto);
      await this.auditHelper
        .log({
          entityTypeId: 'insurerModel',
          entityId: id,
          actionDesc: "UPDATE",
          sourceService: "motor-insurance-svc",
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
        })
        .catch((err) => console.error("Audit log failed", err));
      return {
        ...updated,
        gInsurerName: insurer?.companyName || null,
        mModelName: motorModel?.name || null,
        iMakeName: insurerMake?.name || null,
      };
    } catch (error) {
      await this.auditHelper
        .log({
          entityTypeId: 'insurerModel',
          entityId: id,
          actionDesc: "UPDATE",
          sourceService: "motor-insurance-svc",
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
        .catch((err) => console.error("Audit log failed", err));
      ResponseFactory.error(error.message);
    }
  }

  async deleteModel(ids: string[], meta?: any) {
    try {
      const existing: any = await this.repo.findAll("insurerModel", {
        where: { id: { in: ids } },
        select: { id: true },
      });
      const foundIds = existing.map((item) => item.id);

      if (existing.length !== ids.length) {
        const notFound = ids.filter((id) => !foundIds.includes(id));
        throw ResponseFactory.notFound(
          `Insurer Model(s) with ID(s) ${notFound.join(", ")} not found`
        );
      }

      const result = await this.repo.updateMany(
        "insurerModel",
        { id: { in: ids } },
        { isDeleted: true }
      );
      await this.auditHelper.log({
        entityTypeId: 'insurerModel',
        entityId: foundIds.join(','),
        actionDesc: 'DELETE',
        sourceService: 'motor-insurance-svc',
        severity: 'INFO',
        deltaData: { deletedIds: foundIds },
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
        performedByName: meta?.username,
        performedBy: meta?.createdBy,
        eventCategory: 'DOMAIN',
      }).catch(err => this.logger.error({ action: 'AUDIT_LOG_FAILED', error: err.message }));

      return { deleted: result.count, ids };
    } catch (error) {
      await this.auditHelper.log({
        entityTypeId: 'insurerModel',
        entityId: Array.isArray(ids) ? ids.join(",") : ids,
        actionDesc: 'DELETE',
        sourceService: 'motor-insurance-svc',
        severity: 'ERROR',
        metadata: { error: error.message, stack: error.stack },
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
        performedByName: meta?.username,
        performedBy: meta?.createdBy,
        eventCategory: 'DOMAIN',
      }).catch(err => this.logger.error({ action: 'AUDIT_LOG_FAILED', error: err.message }));
      throw error
    }
  }

  // ============================================================================
  // BULK OPERATIONS
  // ============================================================================

  async bulkCreateModels(dtos: CreateInsurerModelDto[]) {
    const results = {
      success: [] as any[],
      failed: [] as { dto: CreateInsurerModelDto; error: string }[],
    };

    const batches = this.chunkArray(dtos, 10);

    for (const batch of batches) {
      const batchResults = await Promise.allSettled(
        batch.map((dto) => this.createModel(dto))
      );

      batchResults.forEach((result, index) => {
        if (result.status === "fulfilled") {
          results.success.push(result.value);
        } else {
          results.failed.push({
            dto: batch[index],
            error: result.reason.message || "Unknown error",
          });
        }
      });
    }

    return results;
  }



}
