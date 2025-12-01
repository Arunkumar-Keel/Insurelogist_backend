import { RepositoryService } from "@app/shared/repositories/prisma.respository";
import { Injectable, Logger } from "@nestjs/common";
import { PrismaService } from "../prisma-service/prisma.service";
import { DynamicGrpcValidationService } from "../../../../libs/grpc/dynamic-grpc-validation.service";
import { buildQueryOptions } from "@app/shared/utils/query-utils";
import {
  CreateFormBlueprintDto,
  UpdateFormBlueprintDto,
} from "../dtos/form-blue-print";
import { ResponseFactory } from "@app/shared";

@Injectable()
export class FormBlueprintService {
  private readonly logger = new Logger(FormBlueprintService.name);
  private readonly repo: RepositoryService;

  constructor(
    private readonly prisma: PrismaService,
    private readonly grpcValidator: DynamicGrpcValidationService
  ) {
    this.repo = new RepositoryService(prisma);
  }

  // Helper to normalize dates and response structure for gRPC
  private normalizeFormBlueprint(blueprint: any, gProductName?: string) {
    console.log("gProductNamegProductName", gProductName);

    return {
      id: blueprint.id || "",
      gProductId: blueprint.gProductId || "",
      apiCategoryId: blueprint.apiCategoryId || "",
      version: blueprint.version || "",
      jsonSchema: blueprint.jsonSchema || {},
      effectiveFrom:
        blueprint.effectiveFrom instanceof Date
          ? blueprint.effectiveFrom.toISOString()
          : blueprint.effectiveFrom || "",
      effectiveTo:
        blueprint.effectiveTo instanceof Date
          ? blueprint.effectiveTo.toISOString()
          : blueprint.effectiveTo || "",
      isActive: blueprint.isActive ?? false,
      isDeleted: blueprint.isDeleted ?? false,
      createdBy: blueprint.createdBy || "",
      updatedBy: blueprint.updatedBy || "",
      deletedBy: blueprint.deletedBy || "",
      createdAt:
        blueprint.createdAt instanceof Date
          ? blueprint.createdAt.toISOString()
          : blueprint.createdAt || "",
      updatedAt:
        blueprint.updatedAt instanceof Date
          ? blueprint.updatedAt.toISOString()
          : blueprint.updatedAt || "",
      deletedAt:
        blueprint.deletedAt instanceof Date
          ? blueprint.deletedAt.toISOString()
          : blueprint.deletedAt || "",
      gProductName: gProductName || "",
    };
  }

  // Validate JSON Schema structure
  private validateJsonSchema(jsonSchema: any): void {
    if (!jsonSchema || typeof jsonSchema !== "object") {
      throw ResponseFactory.badRequest("jsonSchema must be a valid object");
    }
  }

  // Validate date range
  private validateDateRange(effectiveFrom: string, effectiveTo?: string): void {
    const fromDate = new Date(effectiveFrom);

    if (isNaN(fromDate.getTime())) {
      throw ResponseFactory.badRequest(
      "effectiveFrom must be a valid date",
      );
    }

    if (effectiveTo) {
      const toDate = new Date(effectiveTo);
      if (isNaN(toDate.getTime())) {
        throw ResponseFactory.badRequest(
          "effectiveTo must be a valid date",
        );
      }

      if (toDate <= fromDate) {
        throw ResponseFactory.badRequest(
         "effectiveTo must be after effectiveFrom",
        );
      }
    }
  }

  // Check for duplicate version
  private async checkDuplicateVersion(
    gProductId: string,
    apiCategoryId: string,
    version: string,
    excludeId?: string
  ): Promise<void> {
    const where: any = {
      gProductId,
      apiCategoryId,
      version,
      isDeleted: false,
    };

    if (excludeId) {
      where.id = { not: excludeId };
    }

    const existing = await this.prisma.formBlueprint.findFirst({ where });

    if (existing) {
      throw ResponseFactory.conflict(
      `Form Blueprint with version ${version} already exists for this product and category`,
      );
    }
  }

  async createFormBlueprint(dto: CreateFormBlueprintDto) {
    console.log("data in svc", dto);

    try {
      this.validateJsonSchema(dto.jsonSchema);

      this.validateDateRange(dto.effectiveFrom, dto.effectiveTo);

      // Validate gProductId via gRPC
      const isGProductIdExists = await this.grpcValidator.verify(
        "masters",
        "GetGeneralKeyValueCategory",
        { id: dto.gProductId },
        "general product",
        { returnData: true }
      );

      // Validate apiCategoryId
      const isCategoryIdExists =
        await this.prisma.apiEngineKeyValueStore.findFirst({
          where: {
            id: dto.apiCategoryId,
            isDeleted: false,
          },
        });

      if (!isCategoryIdExists) {
        throw ResponseFactory.notFound(
           `API Category with ID ${dto.apiCategoryId} not found`,
        );
      }

      // Check for duplicate version
      await this.checkDuplicateVersion(
        dto.gProductId,
        dto.apiCategoryId,
        dto.version
      );

      // Create form blueprint
      const formBlueprint = await this.prisma.formBlueprint.create({
        data: {
          gProductId: dto.gProductId,
          apiCategoryId: dto.apiCategoryId,
          version: dto.version,
          jsonSchema: dto.jsonSchema as any,
          effectiveFrom: new Date(dto.effectiveFrom),
          effectiveTo: dto.effectiveTo ? new Date(dto.effectiveTo) : null,
          isActive: dto.isActive ?? true,
          createdBy: dto.createdBy || "system",
        },
      });

      this.logger.log(`Form Blueprint created: ${formBlueprint.id}`);

      return this.normalizeFormBlueprint(
        formBlueprint,
        isGProductIdExists?.categoryName
      );
    } catch (error) {
      if (error instanceof ResponseFactory) {
        throw error;
      }

      this.logger.error("Error creating form blueprint", error);

      // Handle Prisma specific errors
      if (error.code === "P2002") {
        throw ResponseFactory.conflict(
        "A form blueprint with this combination already exists"
        );
      }

      throw ResponseFactory.internalError(
       `Failed to create form blueprint: ${error.message}`,
      );
    }
  }

  async getFormBlueprint(id: string) {
    try {
      if (!id || id.trim() === "") {
        throw ResponseFactory.badRequest(
         "Form Blueprint ID is required",
        );
      }

      const formBlueprint = await this.prisma.formBlueprint.findFirst({
        where: {
          id,
          isDeleted: false,
        },
      });

      if (!formBlueprint) {
        throw ResponseFactory.notFound(
          `Form Blueprint with ID ${id} not found`
        );
      }
      const gProductName = await this.getGProductName(formBlueprint.gProductId);

      return this.normalizeFormBlueprint(formBlueprint, gProductName);
    } catch (error) {
      if (error instanceof ResponseFactory) {
        throw error;
      }

      this.logger.error(`Error fetching form blueprint ${id}`, error);
      throw ResponseFactory.internalError(
       `Failed to fetch form blueprint: ${error.message}`,
      );
    }
  }

  async updateFormBlueprint(dto: { id: string } & UpdateFormBlueprintDto) {
    try {
      if (!dto.id || dto.id.trim() === "") {
        throw ResponseFactory.badRequest(
           "Form Blueprint ID is required",
        );
      }

      // Check if blueprint exists
      const existingBlueprint = await this.prisma.formBlueprint.findFirst({
        where: {
          id: dto.id,
          isDeleted: false,
        },
      });

      if (!existingBlueprint) {
        throw ResponseFactory.notFound(
          `Form Blueprint with ID ${dto.id} not found`,
        );
      }

      // Validate JSON Schema if provided
      if (dto.jsonSchema !== undefined) {
        this.validateJsonSchema(dto.jsonSchema);
      }

      // Validate date range if dates are being updated
      const effectiveFrom =
        dto.effectiveFrom || existingBlueprint.effectiveFrom.toISOString();
      const effectiveTo =
        dto.effectiveTo !== undefined
          ? dto.effectiveTo
          : existingBlueprint.effectiveTo?.toISOString();

      this.validateDateRange(effectiveFrom, effectiveTo);

      // Validate gProductId if being updated
      if (dto.gProductId && dto.gProductId !== existingBlueprint.gProductId) {
        await this.grpcValidator.verify(
          "masters",
          "GetGeneralKeyValueCategory",
          { id: dto.gProductId },
          "general product",
          { returnData: false }
        );
      }

      // Validate apiCategoryId if being updated
      if (
        dto.apiCategoryId &&
        dto.apiCategoryId !== existingBlueprint.apiCategoryId
      ) {
        const isCategoryIdExists =
          await this.prisma.apiEngineKeyValueStore.findFirst({
            where: {
              id: dto.apiCategoryId,
              isDeleted: false,
            },
          });

        if (!isCategoryIdExists) {
          throw ResponseFactory.notFound(
         `API Category with ID ${dto.apiCategoryId} not found`,
          );
        }
      }

      // Check for duplicate version if relevant fields are being updated
      if (dto.gProductId || dto.apiCategoryId || dto.version) {
        await this.checkDuplicateVersion(
          dto.gProductId || existingBlueprint.gProductId,
          dto.apiCategoryId || existingBlueprint.apiCategoryId,
          dto.version || existingBlueprint.version,
          dto.id
        );
      }

      // Build update data
      const updateData: any = {
        updatedAt: new Date(),
      };

      if (dto.gProductId !== undefined) updateData.gProductId = dto.gProductId;
      if (dto.apiCategoryId !== undefined)
        updateData.apiCategoryId = dto.apiCategoryId;
      if (dto.version !== undefined) updateData.version = dto.version;
      if (dto.jsonSchema !== undefined)
        updateData.jsonSchema = dto.jsonSchema as any;
      if (dto.effectiveFrom !== undefined)
        updateData.effectiveFrom = new Date(dto.effectiveFrom);
      if (dto.effectiveTo !== undefined) {
        updateData.effectiveTo = dto.effectiveTo
          ? new Date(dto.effectiveTo)
          : null;
      }
      if (dto.isActive !== undefined) updateData.isActive = dto.isActive;
      if (dto.updatedBy !== undefined) updateData.updatedBy = dto.updatedBy;

      const updatedBlueprint = await this.prisma.formBlueprint.update({
        where: { id: dto.id },
        data: updateData,
      });

      const finalGProductId = dto.gProductId || existingBlueprint.gProductId;
      const gProductName = await this.getGProductName(finalGProductId);
      return this.normalizeFormBlueprint(updatedBlueprint, gProductName);
    } catch (error) {
      if (error instanceof ResponseFactory) {
        throw error;
      }

      this.logger.error(`Error updating form blueprint ${dto.id}`, error);

      if (error.code === "P2002") {
        throw ResponseFactory.conflict(
          "A form blueprint with this combination already exists",
        );
      }

      if (error.code === "P2025") {
        throw ResponseFactory.notFound(
         `Form Blueprint with ID ${dto.id} not found`,
        );
      }

      throw ResponseFactory.internalError(
      `Failed to update form blueprint: ${error.message}`,
      );
    }
  }

  async listFormBlueprints(payload: {
    page?: number;
    limit?: number;
    filters?: Record<string, any>;
    sortBy?: string;
    sortOrder?: "asc" | "desc";
    searchTerm?: string;
    dropdown?: boolean;
    isActive?: boolean;
    gProductId?: string;
    apiCategoryId?: string;
  }) {
    try {
      const {
        page = 1,
        limit = 10,
        filters = {},
        sortBy = "createdAt",
        sortOrder = "desc",
        searchTerm,
        dropdown = false,
        isActive,
        gProductId,
        apiCategoryId,
      } = payload;

      // Validate pagination
      if (page < 1) {
        throw ResponseFactory.badRequest("Page must be greater than 0");
      }

      if (limit < 1 || limit > 100) {
        throw ResponseFactory.badRequest("Limit must be between 1 and 100");
      }

      const where: Record<string, any> = { isDeleted: false };

      if (isActive !== undefined) where.isActive = isActive;
      if (gProductId) where.gProductId = gProductId;
      if (apiCategoryId) where.apiCategoryId = apiCategoryId;
      if (filters.createdBy) where.createdBy = filters.createdBy;
      if (filters.updatedBy) where.updatedBy = filters.updatedBy;

      if (searchTerm) {
        where.OR = [
          { version: { contains: searchTerm, mode: "insensitive" } },
          { gProductId: { contains: searchTerm, mode: "insensitive" } },
        ];
      }

      const queryOptions = buildQueryOptions({
        entityName: "formBlueprint",
        filters: where,
        searchTerm,
        sortBy,
        sortOrder,
        page,
        limit,
        dropdown,
        deletedField: "isDeleted",
      });

      const { dropdown: _unused, ...repoQuery } = queryOptions;

      const [items, totalItems] = await Promise.all([
        this.prisma.formBlueprint.findMany({
          where: repoQuery.where,
          skip: repoQuery.skip,
          take: repoQuery.take,
          orderBy: repoQuery.orderBy,
        }),
        this.prisma.formBlueprint.count({
          where: repoQuery.where,
        }),
      ]);

      const totalPages = Math.ceil(totalItems / limit);

      const gProductIds = [...new Set(items.map((item) => item.gProductId))];
      const gProductNamesMap = new Map<string, string>();

      await Promise.all(
        gProductIds.map(async (productId) => {
          const name = await this.getGProductName(productId);
          gProductNamesMap.set(productId, name);
        })
      );

      const normalizedItems = items.map((item) =>
        this.normalizeFormBlueprint(
          item,
          gProductNamesMap.get(item.gProductId) || ""
        )
      );
      console.log("normalizedItemsnormalizedItems", normalizedItems);

      return {
        items: normalizedItems,
        totalItems,
        totalPages,
        currentPage: page,
        limit,
      };
    } catch (error) {
      if (error instanceof ResponseFactory) {
        throw error;
      }

      this.logger.error("Error listing form blueprints", error);
      throw ResponseFactory.internalError(
        `Failed to list form blueprints: ${error.message}`
      );
    }
  }

  async deleteFormBlueprints(
    ids: string[] | string,
    deletedBy?: string
  ): Promise<{ message: string; deletedIds: string[] }> {
    try {
      const idArray = Array.isArray(ids)
        ? ids.filter(Boolean)
        : ids
            .split(",")
            .map((id) => id.trim())
            .filter(Boolean);

      if (idArray.length === 0) {
        throw ResponseFactory.badRequest("No valid IDs provided for deletion");
      }

      // Check all blueprints exist
      const existingBlueprints = await this.prisma.formBlueprint.findMany({
        where: {
          id: { in: idArray },
          isDeleted: false,
        },
      });

      if (existingBlueprints.length === 0) {
        throw ResponseFactory.notFound(
          "No active form blueprints found for the given IDs"
        );
      }

      const foundIds = existingBlueprints.map((b) => b.id);
      const notFoundIds = idArray.filter((id) => !foundIds.includes(id));

      if (notFoundIds.length > 0) {
        throw ResponseFactory.notFound(
          `Form Blueprints with IDs ${notFoundIds.join(", ")} not found or already deleted`
        );
      }

      // Soft delete in transaction
      await this.prisma.$transaction(
        existingBlueprints.map((blueprint) =>
          this.prisma.formBlueprint.update({
            where: { id: blueprint.id },
            data: {
              isDeleted: true,
              isActive: false,
              deletedBy: deletedBy || "system",
              deletedAt: new Date(),
            },
          })
        )
      );

      this.logger.log(
        `Successfully deleted ${foundIds.length} form blueprint(s)`
      );

      return {
        message: `Successfully deleted ${foundIds.length} form blueprint(s)`,
        deletedIds: foundIds,
      };
    } catch (error) {
      if (error instanceof ResponseFactory) {
        throw error;
      }

      this.logger.error("Error deleting form blueprints", error);
      throw ResponseFactory.internalError(
        `Failed to delete form blueprints: ${error.message}`
      );
    }
  }

  private async getGProductName(gProductId: string): Promise<string> {
    try {
      const gProduct = await this.grpcValidator.verify(
        "masters",
        "GetGeneralKeyValueCategory",
        { id: gProductId },
        "general product",
        { returnData: true }
      );
      return gProduct?.categoryName || "";
    } catch (error) {
      this.logger.warn(
        `Failed to fetch gProduct name for ${gProductId}`,
        error
      );
      return "";
    }
  }
}
