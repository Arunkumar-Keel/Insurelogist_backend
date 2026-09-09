import { RepositoryService } from "@app/shared/repositories/prisma.respository";
import { Inject, Injectable } from "@nestjs/common";
import { CreateSchemaDto, UpdateSchemaDto } from "./dto/schema.dto";
import { ResponseFactory } from "@app/shared";
import { ResponseMessages } from "@app/shared/utils/response-messages";
import { buildQueryOptions } from "@app/shared/utils/query-utils";
import { DynamicGrpcValidationService } from "@app/shared/grpc/validation/dynamic-grpc-validation.service";
import { safe } from "@app/shared/utils/safe-execute";
import type { Logger } from "pino";
import { AuditPublisher } from "@app/shared/audit-log/audit-publisher";

@Injectable()
export class SchemaService {
  constructor(
    private readonly repo: RepositoryService,
    private readonly grpcValidator: DynamicGrpcValidationService,
    private readonly auditHelper: AuditPublisher,
    @Inject("LOGGER") private readonly logger: Logger,
  ) {}

  private schemaResponse(item) {
    return {
      id: item?.id,
      name: item?.name,
      lobId: item?.lobId,
      apiCategoryId: item?.apiCategoryId,
      gProductId: item?.gProductId,
      schemaTypeId: item?.schemaTypeId,
      version: item?.version,
      jsonSchema: item?.jsonSchema,
      compatibilityModeId: item?.compatibilityModeId,
      effectiveFrom: item?.effectiveFrom,
      effectiveTo: item?.effectiveTo,
      isActive: item?.isActive,
      createdAt: item?.createdAt,
      updatedAt: item?.updatedAt,
      apiCategory: item?.apiCategory
        ? {
            id: item?.apiCategory?.id,
            keyName: item?.apiCategory?.keyName,
          }
        : null,
      product: item?.product
        ? {
            id: item?.product?.id,
            keyName: item?.product?.keyName,
          }
        : null,
      compatibilityMode: item?.compatibilityMode
        ? {
            id: item?.compatibilityMode?.id,
            keyName: item?.compatibilityMode?.keyName,
          }
        : null,
      schemaType: item?.schemaType
        ? {
            id: item?.schemaType?.id,
            keyName: item?.schemaType?.keyName,
          }
        : null,
      gSubProductId: item?.gSubProductId,
      subproduct: item?.subproduct
        ? {
            id: item?.subproduct?.id,
            keyName: item?.subproduct?.keyName,
          }
        : null,
    };
  }

  async createSchema(payload: { meta?: any } & CreateSchemaDto): Promise<any> {
    const { meta, ...dto } = payload;
    try {
      if (
        dto.effectiveTo &&
        new Date(dto.effectiveTo) <= new Date(dto.effectiveFrom)
      ) {
        return ResponseFactory.badRequest(
          "Effective To date must be after Effective From date",
        );
      }
      const product = await this.grpcValidator.verify(
        "masters",
        "GetGeneralKeyValueStore",
        { id: dto.gProductId },
        "general product type",
        { returnData: true },
      );
      if (dto.gSubProductId) {
        const subproduct = await this.grpcValidator.verify(
          "masters",
          "GetGeneralKeyValueStore",
          { id: dto.gSubProductId },
          "general product type",
          { returnData: true },
        );
        if (!subproduct) {
          return ResponseFactory.notFound("Invalid gProductId.");
        }
      }
      const existingSchema = await this.repo.findFirst("schema", {
        name: dto.name,
        gProductId: dto.gProductId,
        apiCategoryId: dto.apiCategoryId ?? null,
        schemaTypeId: dto.schemaTypeId,
        version: dto.version,
        isDeleted: false,
      });

      if (existingSchema) {
        this.logger.warn(
          { name: dto.name, version: dto.version },
          "Schema already exists",
        );
        return ResponseFactory.conflict(
          "A schema with the same combination already exists.",
        );
      }
      const [schemaType, apiCategory, compatibilityMode] = await Promise.all([
        this.repo.findFirst("apiEngineKeyValueStore", {
          id: dto.schemaTypeId,
          isDeleted: false,
        }),
        dto.apiCategoryId
          ? this.repo.findFirst("apiEngineKeyValueStore", {
              id: dto.apiCategoryId,
              isDeleted: false,
            })
          : Promise.resolve(true),
        dto.compatibilityModeId
          ? this.repo.findFirst("apiEngineKeyValueStore", {
              id: dto.compatibilityModeId,
              isDeleted: false,
            })
          : Promise.resolve(true),
      ]);

      if (!product) {
        this.logger.warn(`Invalid gProductId: ${dto.gProductId}`);
        return ResponseFactory.notFound("Invalid gProductId.");
      }
      if (!compatibilityMode) {
        return ResponseFactory.notFound("Invalid compatibilityModeId.");
      }
      if (!schemaType) {
        this.logger.warn(
          { name: dto.name, version: dto.version },
          "Schema already exists",
        );
        return ResponseFactory.notFound("Invalid schemaTypeId.");
      }
      if (!apiCategory && dto.apiCategoryId) {
        return ResponseFactory.notFound("Invalid apiCategoryId.");
      }

      const newSchema = (await this.repo.create("schema", {
        name: dto.name,
        apiCategoryId: dto.apiCategoryId ?? null,
        gProductId: dto.gProductId,
        gSubProductId: dto.gSubProductId,
        schemaTypeId: dto.schemaTypeId,
        version: dto.version,
        jsonSchema: dto.jsonSchema,
        compatibilityModeId: dto.compatibilityModeId,
        effectiveFrom: new Date(dto.effectiveFrom),
        effectiveTo: dto.effectiveTo ? new Date(dto.effectiveTo) : null,
        isActive: dto.isActive ?? true,
      })) as any;
      this.logger.info(
        { schemaId: newSchema.id },
        "Schema created successfully",
      );
      await this.auditHelper
        .log({
          entityTypeId: "schema",
          entityId: newSchema.id,
          actionDesc: "CREATE",
          sourceService: "api-engine-svc",
          severity: "INFO",
          deltaData: newSchema,
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: "DOMAIN",
        })
        .catch((err) => console.error("Audit log failed", err));

      return this.schemaResponse(newSchema);
    } catch (error) {
      this.logger.error({
        action: "CREATE_SCHEMA_ERROR",
        error: error.message,
        stack: error.stack,
      });
      await this.auditHelper
        .log({
          entityTypeId: "schema",
          actionDesc: "CREATE",
          sourceService: "api-engine-svc",
          severity: "ERROR",
          fullBeforeData: null,
          fullAfterData: null,
          requestId: meta?.requestId,
          metadata: { error: error.message, stack: error.stack },
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: "DOMAIN",
        })
        .catch((err) => console.error("Audit log failed", err));

      throw error;
    }
  }

  async getSchema(id: string, meta?: any) {
    try {
      const field = await this.repo.findActiveById<any>(
        "schema",
        id,
        undefined,
        { apiCategory: true, compatibilityMode: true, schemaType: true },
      );

      if (!field) {
        this.logger.warn(`Schema not found: ${id}`);
        return ResponseFactory.notFound(ResponseMessages.SCHEMA.NOT_FOUND);
      }

      const [product, subproduct] = await Promise.all([
        field.gProductId
          ? safe(
              this.grpcValidator.verify(
                "masters",
                "GetGeneralKeyValueStore",
                { id: field.gProductId },
                "general product",
                { returnData: true },
              ),
            )
          : null,

        field.gSubProductId
          ? safe(
              this.grpcValidator.verify(
                "masters",
                "GetGeneralKeyValueStore",
                { id: field.gSubProductId },
                "general sub product",
                { returnData: true },
              ),
            )
          : null,
      ]);

      if (field.gProductId && !product) {
        return ResponseFactory.notFound(ResponseMessages.SCHEMA.NOT_FOUND);
      }
      if (field.gSubProductId && !subproduct) {
        return ResponseFactory.notFound(ResponseMessages.SCHEMA.NOT_FOUND);
      }
      const result = {
        ...field,
        product,
        subproduct,
      };
      this.logger.info({ schemaId: id }, "Schema fetched successfully");
      if (meta?.authorization) {
        await this.auditHelper
          .log({
            entityTypeId: "schema",
            entityId: id,
            actionDesc: "VIEW",
            sourceService: "api-engine-svc",
            severity: "INFO",
            deltaData: field,
            requestId: meta?.requestId,
            correlationId: meta?.correlationId,
            ipAddress: meta?.ipAddress,
            userAgent: meta?.userAgent,
            performedByName: meta?.username,
            performedBy: meta?.createdBy,
            eventCategory: "DOMAIN",
          })
          .catch((err) => this.logger.error("Audit log failed", err));
      }
      return this.schemaResponse(result);
    } catch (error) {
      this.logger.error({
        action: "CREATE_SCHEMA_ERROR",
        error: error.message,
        stack: error.stack,
      });
      if (meta?.authorization) {
        await this.auditHelper
          .log({
            entityTypeId: "schema",
            actionDesc: "CREATE",
            sourceService: "api-engine-svc",
            severity: "ERROR",
            fullBeforeData: null,
            fullAfterData: null,
            requestId: meta?.requestId,
            metadata: { error: error.message, stack: error.stack },
            correlationId: meta?.correlationId,
            ipAddress: meta?.ipAddress,
            userAgent: meta?.userAgent,
            performedByName: meta?.username,
            performedBy: meta?.createdBy,
            eventCategory: "DOMAIN",
          })
          .catch((err) => console.error("Audit log failed", err));
      }
      throw error;
    }
  }

  async getSchemaResponse(apiCategoryId: string, schemaTypeId: string) {
    try {
      const field = await this.repo.findFirst<any>("schema", {
        apiCategoryId,
        schemaTypeId,
        isDeleted: false,
      });

      if (!field) {
        return ResponseFactory.notFound(ResponseMessages.SCHEMA.NOT_FOUND);
      }
      const apiCategory = field.apiCategoryId
        ? await this.repo.findFirst<any>("apiEngineKeyValueStore", {
            id: field.apiCategoryId,
            isDeleted: false,
          })
        : null;
      const compatibilityMode = field.compatibilityModeId
        ? await this.repo.findFirst<any>("apiEngineKeyValueStore", {
            id: field.compatibilityModeId,
            isDeleted: false,
          })
        : null;

      const product = field.gProductId
        ? await this.grpcValidator.verify(
            "masters",
            "GetGeneralKeyValueStore",
            { id: field.gProductId },
            "general product",
            { returnData: true },
          )
        : null;

      const result = {
        ...field,
        apiCategory,
        product,
        compatibilityMode,
      };

      return this.schemaResponse(result);
    } catch (error) {
      throw error;
    }
  }

  async updateSchema(
    id: string,
    dto: Partial<UpdateSchemaDto>,
    meta?: any,
  ): Promise<any> {
    try {
      const existing = await this.repo.findFirst<any>("schema", {
        id,
        isDeleted: false,
      });
      if (!existing) {
        this.logger.warn(`Schema not found: ${id}`);
        return ResponseFactory.notFound(ResponseMessages.SCHEMA.NOT_FOUND);
      }
      if (dto.apiCategoryId) {
        const apiCategoryExists = await this.repo.findFirst<any>(
          "apiEngineKeyValueStore",
          { id: dto.apiCategoryId, isDeleted: false },
        );

        if (!apiCategoryExists) {
          return ResponseFactory.notFound(ResponseMessages.CATEGORY.NOT_FOUND);
        }
      }
      if (dto.compatibilityModeId) {
        const compatibilityMode = await this.repo.findFirst<any>(
          "apiEngineKeyValueStore",
          { id: dto.compatibilityModeId, isDeleted: false },
        );

        if (!compatibilityMode) {
          return ResponseFactory.notFound(ResponseMessages.CATEGORY.NOT_FOUND);
        }
        if (dto.gProductId) {
          const product = await this.grpcValidator.verify(
            "masters",
            "GetGeneralKeyValueStore",
            { id: dto.gProductId },
            "general product",
            { returnData: true },
          );

          if (!product) {
            return ResponseFactory.notFound("Invalid gProductId.");
          }
        }

        if (dto.gSubProductId) {
          const subProduct = await this.grpcValidator.verify(
            "masters",
            "GetGeneralKeyValueStore",
            { id: dto.gSubProductId },
            "general sub product",
            { returnData: true },
          );

          if (!subProduct) {
            return ResponseFactory.notFound("Invalid gSubProductId.");
          }
        }
      }
      const updated = await this.repo.update<any, Partial<UpdateSchemaDto>>(
        "schema",
        { id },
        {
          name: dto.name ?? existing.name,
          apiCategoryId: dto.apiCategoryId ?? existing.apiCategoryId,
          schemaTypeId: dto.schemaTypeId ?? existing.schemaType,
          version: dto.version ?? existing.version,
          gProductId: dto.gProductId ?? existing.gProductId,
          gSubProductId: dto.gSubProductId ?? existing.gSubProductId,
          jsonSchema: dto.jsonSchema ?? existing.jsonSchema,
          compatibilityModeId:
            dto.compatibilityModeId ?? existing.compatibilityMode,
          effectiveFrom: dto.effectiveFrom
            ? new Date(dto.effectiveFrom)
            : existing.effectiveFrom,
          effectiveTo: dto.effectiveTo
            ? new Date(dto.effectiveTo)
            : existing.effectiveTo,
          isActive: dto.isActive ?? existing.isActive,
        },
      );
      this.logger.info({ schemaId: id }, "Schema updated successfully");
      await this.auditHelper.log({
        entityTypeId: "schema",
        entityId: id,
        actionDesc: "UPDATE",
        sourceService: "api-engine-svc",
        severity: "INFO",
        fullBeforeData: existing,
        fullAfterData: updated,
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
        performedByName: meta?.username,
        performedBy: meta?.createdBy,
        eventCategory: "DOMAIN",
      });

      return this.schemaResponse(updated);
    } catch (error) {
      this.logger.error({
        action: "CREATE_SCHEMA_ERROR",
        error: error.message,
        stack: error.stack,
      });

      await this.auditHelper
        .log({
          entityTypeId: "schema",
          actionDesc: "CREATE",
          sourceService: "api-engine-svc",
          severity: "ERROR",
          fullBeforeData: null,
          fullAfterData: null,
          requestId: meta?.requestId,
          metadata: { error: error.message, stack: error.stack },
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: "DOMAIN",
        })
        .catch((err) => console.error("Audit log failed", err));

      throw error;
    }
  }

  async deleteSchema(ids: string[] | string, meta?: any) {
    try {
      const idArray = Array.isArray(ids)
        ? ids.filter(Boolean)
        : ids
            .split(",")
            .map((id) => id.trim())
            .filter(Boolean);

      const existing = await this.repo.findAll<any>("schema", {
        where: { id: { in: idArray }, isDeleted: false },
      });

      const foundIds = existing.map((field) => field.id);
      const notFoundIds = idArray.filter((id) => !foundIds.includes(id));

      if (notFoundIds.length > 0) {
        this.logger.warn(
          { action: "DELETE_SCHEMA_NOT_FOUND", notFoundIds },
          "Some Schema IDs not found or already deleted",
        );
        return ResponseFactory.notFound(
          `Schema with IDs ${notFoundIds.join(", ")} not found or already deleted.`,
        );
      }

      await Promise.all(
        foundIds.map((id) =>
          this.repo.update(
            "schema",
            { id },
            { isDeleted: true, updatedAt: new Date() },
          ),
        ),
      );
      await this.auditHelper.log({
        entityTypeId: "schema",
        entityId: foundIds.join(","),
        actionDesc: "DELETE",
        sourceService: "api-engine-svc",
        severity: "INFO",
        deltaData: { deletedIds: foundIds },
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
        performedByName: meta?.username,
        performedBy: meta?.createdBy,
        eventCategory: "DOMAIN",
      });

      this.logger.info(
        { action: "DELETE_SCHEMA_SUCCESS", deletedIds: foundIds },
        `Deleted ${foundIds.length} Schema successfully`,
      );
    } catch (error) {
      this.logger.error(
        {
          action: "DELETE_SCHEMA_ERROR",
          ids,
          error: error.message,
          stack: error.stack,
        },
        "Error occurred while deleting Schema",
      );

      await this.auditHelper
        .log({
          entityTypeId: "schema",
          entityId: Array.isArray(ids) ? ids.join(",") : ids,
          actionDesc: "DELETE",
          sourceService: "api-engine-svc",
          severity: "ERROR",
          metadata: { error: error.message, stack: error.stack },
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: "DOMAIN",
        })
        .catch((err) =>
          this.logger.error({ action: "AUDIT_LOG_FAILED", error: err.message }),
        );

      throw error;
    }
  }

  async listSchema(pagination: {
    page?: number;
    limit?: number;
    filters?: Record<string, any>;
    sortBy?: string;
    sortOrder?: "asc" | "desc";
    searchTerm?: string;
    dropdown?: boolean;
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
      } = pagination;

      const { where, orderBy, take, skip, select } = buildQueryOptions({
        entityName: "schema",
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
        ...(take !== undefined && { take }),
        ...(skip !== undefined && { skip }),
      };

      if (dropdown) {
        if (select && Object.keys(select).length > 0) {
          query.select = select;
        }
      } else {
        query.include = {
          apiCategory: true,
          compatibilityMode: true,
          schemaType: true,
        };
      }

      const [items, total] = await Promise.all([
        this.repo.findAll<any>("schema", query),
        this.repo.count<any>("schema", where),
      ]);

      const validatedItems = (
        await Promise.all(
          items.map(async (item: any) => {
            let product: any = null;
            let subproduct: any = null;

            try {
              if (item.gProductId) {
                product = await this.grpcValidator.verify(
                  "masters",
                  "GetGeneralKeyValueStore",
                  { id: item.gProductId },
                  "product",
                  { returnData: true },
                );
              }

              if (item.gSubProductId) {
                subproduct = await this.grpcValidator.verify(
                  "masters",
                  "GetGeneralKeyValueStore",
                  { id: item.gSubProductId },
                  "subproduct",
                  { returnData: true },
                );
              }
            } catch {
              return null;
            }

            if (
              (item.gProductId && !product) ||
              (item.gSubProductId && !subproduct)
            ) {
              return null;
            }

            return this.schemaResponse({
              ...item,
              product,
              subproduct,
            });
          }),
        )
      ).filter(Boolean);

      if (dropdown) {
        return {
          items: validatedItems,
          total: validatedItems.length,
          page: 1,
          totalPages: 1,
          limit: validatedItems.length,
        };
      }

      return {
        items: validatedItems,
        total: validatedItems.length,
        page,
        totalPages: Math.ceil(total / limit),
        limit,
      };
    } catch (error) {
      this.logger.error(
        {
          action: "LIST_SCHEMA_ERROR",
          error: error.message,
          stack: error.stack,
        },
        "Error occurred while listing schema",
      );

      throw error;
    }
  }
}
