import { Injectable, Logger } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import {
  CreateInsurerModelDto,
  UpdateInsurerModelDto,
} from "../model/dtos/insurer-veh-model.dto";
import { RepositoryService } from "@app/shared/repositories/prisma.respository";
import { ResponseFactory } from "@app/shared";
import { DynamicGrpcValidationService } from "@app/shared/grpc/validation/dynamic-grpc-validation.service";

@Injectable()
export class InsurerModelService {
  private readonly logger = new Logger(InsurerModelService.name);
  private readonly MAX_BATCH_SIZE = 50;
  private readonly repo: RepositoryService;

  constructor(
    private readonly prisma: PrismaService,
    private readonly grpcValidator: DynamicGrpcValidationService
  ) {
    this.repo = new RepositoryService(prisma);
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

  async createModel(dto: CreateInsurerModelDto) {
    try {
      const { insurer, motorModel, insurerMake } =
        await this.validateRelatedEntities(dto);

      const created: any = await this.repo.create("insurerModel", dto);

      return {
        ...created,
        gInsurerName: insurer.companyName || null,
        mModelName: motorModel.name || null,
        iMakeName: insurerMake.name || null,
        createdBy: insurerMake.createdBy || "user001",
      };
    } catch (error) {
      ResponseFactory.error(error.message);
    }
  }

  async getModel(id: string) {
    const model = await this.repo.findUnique("insurerModel", { where: { id } });
    if (!model)
      ResponseFactory.notFound(`Insurer Model with ID ${id} not found`);

    const [enrichedModel] = await this.enrichItemsWithNames([model]);
    return enrichedModel;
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

    const allowedSortFields = ["name", "createdAt", "updatedAt"];
    const orderField = allowedSortFields.includes(sortBy)
      ? sortBy
      : "createdAt";
    const orderDirection = sortOrder === "asc" ? "asc" : "desc";

    const where: any = { isDeleted };
    if (isActive !== undefined) where.isActive = isActive;
    if (searchTerm) where.name = { contains: searchTerm, mode: "insensitive" };
    if (gInsurerId) where.gInsurerId = gInsurerId;

    if (dropdown) {
      const items = await this.repo.findAll("insurerModel", {
        where,
        orderBy: { [orderField]: orderDirection },
        select: {
          id: true,
          name: true,
          gInsurerId: true,
          mModelId: true,
          iMakeId: true,
        },
      });
      return { items, totalItems: items.length };
    }

    const skip = (page - 1) * limit;
    const [items, totalItems] = await Promise.all([
      this.repo.findAll("insurerModel", {
        skip,
        take: limit,
        where,
        orderBy: { [orderField]: orderDirection },
      }),
      this.repo.count("insurerModel", where),
    ]);

    const enrichedItems = await this.enrichItemsWithNames(items);

    return { items: enrichedItems, totalItems };
  }

  async updateModel(id: string, dto: UpdateInsurerModelDto) {
    const existing = await this.repo.findUnique("insurerModel", {
      where: { id },
    });
    if (!existing)
      throw ResponseFactory.notFound(`Insurer Model with ID ${id} not found`);

    try {
      const { insurer, motorModel, insurerMake } =
        await this.validateRelatedEntities(dto);

      const updated = await this.repo.update("insurerModel", { id }, dto);

      return {
        ...updated,
        gInsurerName: insurer?.companyName || null,
        mModelName: motorModel?.name || null,
        iMakeName: insurerMake?.name || null,
      };
    } catch (error) {
      ResponseFactory.error(error.message);
    }
  }

  async deleteModel(ids: string[]) {
    const existing: any = await this.repo.findAll("insurerModel", {
      where: { id: { in: ids } },
      select: { id: true },
    });

    if (existing.length !== ids.length) {
      const foundIds = existing.map((item) => item.id);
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

    return { deleted: result.count, ids };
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
