import { RepositoryService } from "@app/shared/repositories/prisma.respository";
import { Inject, Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma-service/prisma.service";
import { ResponseFactory } from "@app/shared";
import { ResponseMessages } from "@app/shared/utils/response-messages";
import {
  FieldDictionaryDto,
  UpdateFieldDictionaryDto,
} from "./dto/field-dictionary.dto";
import { buildQueryOptions } from "@app/shared/utils/query-utils";
import { AuditPublisher } from "@app/shared/audit-log/audit-publisher";
import type { Logger } from "pino";
import { FieldDictionary } from "./interface/field-dictionary.interface";
import { DynamicGrpcValidationService } from "@app/shared/grpc/validation/dynamic-grpc-validation.service";
import { safe } from "@app/shared/utils/safe-execute";

@Injectable()
export class FieldDictionaryService {
  private readonly repo: RepositoryService;
  constructor(
    private readonly prisma: PrismaService,
    private readonly grpcValidator: DynamicGrpcValidationService,
    private readonly auditHelper: AuditPublisher,
    @Inject("LOGGER") private readonly logger: Logger
  ) {
    this.repo = new RepositoryService(prisma);
  }

  async createFieldDictionary(payload: { meta?: any } & FieldDictionaryDto) {
    const { meta, ...dto } = payload;
    try {
      const dataType = await this.repo.findFirst("apiEngineKeyValueStore", {
        id: dto.dataTypeId,
        isDeleted: false,
      });
      if (!dataType) {
        this.logger.warn(
          {
            action: "CREATE_FIELD_DICTIONARY_DATA_TYPE_NOT_FOUND",
            dataTypeId: dto.dataTypeId,
          },
          "Data type not found for Field Dictionary creation"
        );
        return ResponseFactory.notFound(
          ResponseMessages.FIELD_DICTIONARY.DATA_TYPE_NOT_FOUND
        );
      }

      // Validate Widget Type (optional)
      if (dto.widgetTypeId) {
        const widgetType = await this.repo.findFirst("apiEngineKeyValueStore", {
          id: dto.widgetTypeId,
          isDeleted: false,
        });
        if (!widgetType) {
          this.logger.warn(
            {
              action: "CREATE_FIELD_DICTIONARY_WIDGET_TYPE_NOT_FOUND",
              widgetTypeId: dto.widgetTypeId,
            },
            "Widget type not found for Field Dictionary creation"
          );
          return ResponseFactory.notFound(
            ResponseMessages.FIELD_DICTIONARY.WIDGET_TYPE_NOT_FOUND
          );
        }
      }

      // Validate Category
      const fieldCategory = await this.repo.findFirst(
        "apiEngineKeyValueStore",
        {
          id: dto.fieldCategoryId,
          isDeleted: false,
        }
      );
      if (!fieldCategory) {
        this.logger.warn(
          {
            action: "CREATE_FIELD_DICTIONARY_CATEGORY_NOT_FOUND",
            fieldCategoryId: dto.fieldCategoryId,
          },
          "Field category not found"
        );
        return ResponseFactory.notFound(
          ResponseMessages.FIELD_DICTIONARY.CATEGORY_NOT_FOUND
        );
      }

      // Validate Product
      if (!dto.gProductId) {
        this.logger.warn(
          {
            action: "CREATE_FIELD_DICTIONARY_MISSING_PRODUCT",
          },
          "gProductId missing in Field Dictionary creation"
        );
        return ResponseFactory.badRequest("Missing required field: gProductId");
      }

      const product = await this.grpcValidator.verify(
        "masters",
        "getGeneralKeyValueStore",
        { id: dto.gProductId },
        "general product",
        { returnData: true }
      );

      if (!product) {
        this.logger.warn(
          {
            action: "CREATE_FIELD_DICTIONARY_PRODUCT_NOT_FOUND",
            gProductId: dto.gProductId,
          },
          "Product not found for Field Dictionary creation"
        );
        return ResponseFactory.notFound(
          ResponseMessages.FIELD_DICTIONARY.PRODUCT_NOT_FOUND
        );
      }

      const subproduct = await this.grpcValidator.verify(
        "masters",
        "getGeneralKeyValueStore",
        { id: dto.gSubProductId },
        "general product",
        { returnData: true }
      );

      if (!subproduct) {
        this.logger.warn(
          {
            action: "CREATE_FIELD_DICTIONARY_PRODUCT_NOT_FOUND",
            gProductId: dto.gSubProductId,
          },
          "sub Product not found for Field Dictionary creation"
        );
        return ResponseFactory.notFound(
          ResponseMessages.FIELD_DICTIONARY.PRODUCT_NOT_FOUND
        );
      }

      // Check duplicate
      const existingField = await this.repo.findFirst("fieldDictionary", {
        gProductId: dto.gProductId,
        name: dto.name,
        fieldCategoryId: dto.fieldCategoryId,
        isDeleted: false,
      });

      if (existingField) {
        this.logger.warn(
          {
            action: "CREATE_FIELD_DICTIONARY_DUPLICATE",
            name: dto.name,
            gProductId: dto.gProductId,
          },
          "Field Dictionary already exists"
        );
        return ResponseFactory.conflict(
          ResponseMessages.FIELD_DICTIONARY.ALREADY_EXISTS
        );
      }

      const newField = await this.repo.create<
        FieldDictionary,
        Partial<FieldDictionary>
      >("fieldDictionary", {
        name: dto.name,
        label: dto.label,
        dataTypeId: dto.dataTypeId,
        constraints: dto.constraints,
        widgetTypeId: dto.widgetTypeId,
        widgetOptions: dto.widgetOptions,
        fieldCategoryId: dto.fieldCategoryId,
        isRequired: dto.isRequired,
        gProductId: dto.gProductId,
        gSubProductId: dto.gSubProductId,
        description: dto.description,
        isActive: dto.isActive ?? true,
      });

      this.logger.info(
        {
          action: "CREATE_FIELD_DICTIONARY_SUCCESS",
          fieldId: newField.id,
          name: newField.name,
        },
        "Field Dictionary created successfully"
      );

      // AUDIT LOG
      await this.auditHelper
        .log({
          entityId: newField.id,
          actionDesc: "CREATE",
          sourceService: "api-engine-service",
          severity: "INFO",
          fullAfterData: newField,
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
        })
        .catch((err) =>
          this.logger.error({
            action: "AUDIT_LOG_FAILED",
            error: err.message,
          })
        );

      return newField;
    } catch (error) {
      this.logger.error(
        {
          action: "CREATE_FIELD_DICTIONARY_ERROR",
          error: error.message,
          stack: error.stack,
          dto,
        },
        "Error occurred while creating Field Dictionary"
      );

      // Error audit log
      await this.auditHelper
        .log({
          actionDesc: "CREATE",
          sourceService: "api-engine-service",
          severity: "ERROR",
          metadata: { error: error.message, stack: error.stack },
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
        })
        .catch((err) =>
          this.logger.error({
            action: "AUDIT_LOG_FAILED",
            error: err.message,
          })
        );

      throw error;
    }
  }

  async getFieldDictionary(id: string, meta?: any) {
    try {
      const field = await this.repo.findFirst<FieldDictionary>(
        "fieldDictionary",
        { id, isDeleted: false }
      );

      if (!field) {
        this.logger.warn(
          { action: "GET_FIELD_DICTIONARY_NOT_FOUND", fieldId: id },
          "Field Dictionary not found"
        );

        return ResponseFactory.notFound(
          ResponseMessages.FIELD_DICTIONARY.NOT_FOUND
        );
      }

      const [dataType, widgetType, fieldCategory] = await Promise.all([
        field.dataTypeId
          ? this.repo.findFirst("apiEngineKeyValueStore", {
              id: field.dataTypeId,
              isDeleted: false,
            })
          : null,

        field.widgetTypeId
          ? this.repo.findFirst("apiEngineKeyValueStore", {
              id: field.widgetTypeId,
              isDeleted: false,
            })
          : null,

        field.fieldCategoryId
          ? this.repo.findFirst("apiEngineKeyValueStore", {
              id: field.fieldCategoryId,
              isDeleted: false,
            })
          : null,
      ]);

      if (!dataType || !widgetType || !fieldCategory) {
        this.logger.warn(
          {
            action: "GET_FIELD_DICTIONARY_KV_MISSING",
            fieldId: id,
          },
          "Required key-value dependencies missing"
        );

        return ResponseFactory.notFound(
          ResponseMessages.FIELD_DICTIONARY.NOT_FOUND
        );
      }

      let product: any = null;

      if (field.gProductId) {
        try {
          product = await this.grpcValidator.verify(
            "masters",
            "GetGeneralKeyValueStore",
            { id: field.gProductId },
            "general product",
            { returnData: true }
          );
        } catch (err) {
          this.logger.warn(
            {
              action: "GET_FIELD_DICTIONARY_PRODUCT_NOT_FOUND",
              gProductId: field.gProductId,
              error: err.message,
            },
            "Associated product not found via gRPC"
          );

          return ResponseFactory.notFound(
            ResponseMessages.FIELD_DICTIONARY.NOT_FOUND
          );
        }
      }

      if (!product) {
        return ResponseFactory.notFound(
          ResponseMessages.FIELD_DICTIONARY.NOT_FOUND
        );
      }

      let subproduct: any = null;

      if (field.gSubProductId) {
        try {
          subproduct = await this.grpcValidator.verify(
            "masters",
            "GetGeneralKeyValueStore",
            { id: field.gSubProductId },
            "general sub product",
            { returnData: true }
          );
        } catch (err) {
          this.logger.warn(
            {
              action: "GET_FIELD_DICTIONARY_PRODUCT_NOT_FOUND",
              gSubProductId: field.gSubProductId,
              error: err.message,
            },
            "Associated product not found via gRPC"
          );

          return ResponseFactory.notFound(
            ResponseMessages.FIELD_DICTIONARY.NOT_FOUND
          );
        }
      }

      if (!subproduct) {
        return ResponseFactory.notFound(
          ResponseMessages.FIELD_DICTIONARY.NOT_FOUND
        );
      }

      const result = {
        ...field,
        product,
        subproduct,
        dataType,
        widgetType,
        fieldCategory,
      };

      await this.auditHelper
        .log({
          entityId: id,
          actionDesc: "VIEW",
          sourceService: "api-engine-service",
          severity: "INFO",
          fullAfterData: result,
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
        })
        .catch((err) =>
          this.logger.error({
            action: "AUDIT_LOG_FAILED",
            error: err.message,
          })
        );

      this.logger.info(
        { action: "GET_FIELD_DICTIONARY_SUCCESS", fieldId: id },
        "Field Dictionary fetched successfully"
      );

      return result;
    } catch (error) {
      this.logger.error(
        {
          action: "GET_FIELD_DICTIONARY_ERROR",
          fieldId: id,
          error: error.message,
          stack: error.stack,
        },
        "Error occurred while fetching Field Dictionary"
      );

      await this.auditHelper
        .log({
          actionDesc: "VIEW",
          sourceService: "api-engine-service",
          severity: "ERROR",
          metadata: { error: error.message, stack: error.stack },
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
        })
        .catch((err) =>
          this.logger.error({
            action: "AUDIT_LOG_FAILED",
            error: err.message,
          })
        );

      throw error;
    }
  }

  async updateFieldDictionary(
    id: string,
    dto: UpdateFieldDictionaryDto,
    meta?: any
  ) {
    try {
      const existing = await this.repo.findFirst<FieldDictionary>(
        "fieldDictionary",
        { id, isDeleted: false }
      );
      if (!existing) {
        this.logger.warn(
          { action: "UPDATE_FIELD_DICTIONARY_NOT_FOUND", fieldId: id },
          "Field Dictionary not found"
        );
        return ResponseFactory.notFound(
          ResponseMessages.FIELD_DICTIONARY.NOT_FOUND
        );
      }

      if (dto.dataTypeId) {
        const dataType = await this.repo.findFirst("apiEngineKeyValueStore", {
          id: dto.dataTypeId,
          isDeleted: false,
        });

        if (!dataType) {
          this.logger.warn(
            {
              action: "UPDATE_FIELD_DICTIONARY_DATA_TYPE_NOT_FOUND",
              dataTypeId: dto.dataTypeId,
            },
            "Data type not found in update"
          );
          return ResponseFactory.notFound(
            ResponseMessages.FIELD_DICTIONARY.DATA_TYPE_NOT_FOUND
          );
        }
      }

      if (dto.widgetTypeId) {
        const widgetType = await this.repo.findFirst("apiEngineKeyValueStore", {
          id: dto.widgetTypeId,
          isDeleted: false,
        });

        if (!widgetType) {
          this.logger.warn(
            {
              action: "UPDATE_FIELD_DICTIONARY_WIDGET_TYPE_NOT_FOUND",
              widgetTypeId: dto.widgetTypeId,
            },
            "Widget type not found"
          );
          return ResponseFactory.notFound(
            ResponseMessages.FIELD_DICTIONARY.WIDGET_TYPE_NOT_FOUND
          );
        }
      }
      if (dto.fieldCategoryId) {
        const category = await this.repo.findFirst("apiEngineKeyValueStore", {
          id: dto.fieldCategoryId,
          isDeleted: false,
        });

        if (!category) {
          this.logger.warn(
            {
              action: "UPDATE_FIELD_DICTIONARY_CATEGORY_NOT_FOUND",
              fieldCategoryId: dto.fieldCategoryId,
            },
            "Category not found"
          );
          return ResponseFactory.notFound(
            ResponseMessages.FIELD_DICTIONARY.CATEGORY_NOT_FOUND
          );
        }
      }

      let product = null;

      if (dto.gProductId) {
        const productData = await this.grpcValidator.verify(
          "masters",
          "GetGeneralKeyValueStore",
          { id: dto.gProductId },
          "general product",
          { returnData: true }
        );

        if (!productData) {
          this.logger.warn(
            {
              action: "UPDATE_FIELD_DICTIONARY_PRODUCT_NOT_FOUND",
              gProductId: dto.gProductId,
            },
            "Product not found for update"
          );
          return ResponseFactory.notFound(
            ResponseMessages.FIELD_DICTIONARY.PRODUCT_NOT_FOUND
          );
        }

        product = productData;
      }

      let subproduct = null;

      if (dto.gSubProductId) {
        const subproductData = await this.grpcValidator.verify(
          "masters",
          "GetGeneralKeyValueStore",
          { id: dto.gSubProductId },
          "general sub product",
          { returnData: true }
        );

        if (!subproductData) {
          this.logger.warn(
            {
              action: "UPDATE_FIELD_DICTIONARY_PRODUCT_NOT_FOUND",
              gProductId: dto.gSubProductId,
            },
            "Product not found for update"
          );
          return ResponseFactory.notFound(
            ResponseMessages.FIELD_DICTIONARY.PRODUCT_NOT_FOUND
          );
        }

        subproduct = subproductData;
      }
      if (dto.name || dto.fieldCategoryId || dto.gProductId) {
        const duplicate = await this.repo.findFirst("fieldDictionary", {
          id: { not: id },
          name: dto.name ?? existing.name,
          gProductId: dto.gProductId ?? existing.gProductId,
          fieldCategoryId: dto.fieldCategoryId ?? existing.fieldCategoryId,
          isDeleted: false,
        });

        if (duplicate) {
          this.logger.warn(
            {
              action: "UPDATE_FIELD_DICTIONARY_DUPLICATE",
              name: dto.name,
            },
            "Duplicate Field Dictionary found"
          );
          return ResponseFactory.conflict(
            ResponseMessages.FIELD_DICTIONARY.ALREADY_EXISTS
          );
        }
      }

      const updated = await this.repo.update<
        FieldDictionary,
        Partial<FieldDictionary>
      >(
        "fieldDictionary",
        { id },
        {
          name: dto.name ?? existing.name,
          label: dto.label ?? existing.label,
          dataTypeId: dto.dataTypeId ?? existing.dataTypeId,
          constraints: dto.constraints ?? existing.constraints,
          widgetTypeId: dto.widgetTypeId ?? existing.widgetTypeId,
          widgetOptions: dto.widgetOptions ?? existing.widgetOptions,
          fieldCategoryId: dto.fieldCategoryId ?? existing.fieldCategoryId,
          isRequired: dto.isRequired ?? existing.isRequired,
          gProductId: dto.gProductId ?? existing.gProductId,
          gSubProductId: dto.gSubProductId ?? existing.gSubProductId,
          description: dto.description ?? existing.description,
          isActive: dto.isActive ?? existing.isActive,
        }
      );

      const [dataType, widgetType, fieldCategory] = await Promise.all([
        updated.dataTypeId
          ? this.repo.findFirst("apiEngineKeyValueStore", {
              id: updated.dataTypeId,
              isDeleted: false,
            })
          : null,

        updated.widgetTypeId
          ? this.repo.findFirst("apiEngineKeyValueStore", {
              id: updated.widgetTypeId,
              isDeleted: false,
            })
          : null,

        updated.fieldCategoryId
          ? this.repo.findFirst("apiEngineKeyValueStore", {
              id: updated.fieldCategoryId,
              isDeleted: false,
            })
          : null,
      ]);

      const result = {
        ...updated,
        dataType,
        widgetType,
        fieldCategory,
        product,
      };

      await this.auditHelper
        .log({
          entityId: id,
          actionDesc: "UPDATE",
          sourceService: "api-engine-service",
          severity: "INFO",
          fullAfterData: result,
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
        })
        .catch((err) =>
          this.logger.error({ action: "AUDIT_LOG_FAILED", error: err.message })
        );

      this.logger.info(
        { action: "UPDATE_FIELD_DICTIONARY_SUCCESS", id },
        "Field Dictionary updated successfully"
      );

      return result;
    } catch (error) {
      this.logger.error(
        {
          action: "UPDATE_FIELD_DICTIONARY_ERROR",
          fieldId: id,
          error: error.message,
          stack: error.stack,
        },
        "Error occurred during update"
      );

      await this.auditHelper.log({
        actionDesc: "UPDATE",
        sourceService: "api-engine-service",
        severity: "ERROR",
        metadata: { error: error.message, stack: error.stack },
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
      });

      throw error;
    }
  }

  async deleteFieldDictionary(ids: string[] | string, meta?: any) {
    const idArray = Array.isArray(ids)
      ? ids.filter(Boolean)
      : ids
          .split(",")
          .map((id) => id.trim())
          .filter(Boolean);

    const existing = await this.repo.findAll<any>("fieldDictionary", {
      where: { id: { in: idArray }, isDeleted: false },
    });

    const foundIds = existing.map((field) => field.id);
    const notFoundIds = idArray.filter((id) => !foundIds.includes(id));

    if (notFoundIds.length > 0) {
      return ResponseFactory.notFound(
        `Field Dictionary entries with IDs ${notFoundIds.join(", ")} not found or already deleted.`
      );
    }

    await Promise.all(
      foundIds.map((id) =>
        this.repo.update(
          "fieldDictionary",
          { id },
          { isDeleted: true, updatedAt: new Date() }
        )
      )
    );

    return ResponseFactory.success(
      { deletedIds: foundIds },
      ResponseMessages.FIELD_DICTIONARY.DELETE_SUCCESS ||
        "Field Dictionary deleted successfully."
    );
  }

  async listFieldDictionary(pagination: {
    page?: number;
    limit?: number;
    filters?: Record<string, any>;
    sortBy?: string;
    sortOrder?: "asc" | "desc";
    searchTerm?: string;
    dropdown?: boolean;
  }) {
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
      entityName: "fielddictionary",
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

    if (select && Object.keys(select).length > 0) {
      query.select = select;
    } else {
      query.include = {
        dataType: true,
        widgetType: true,
        fieldCategory: true,
      };
    }

    if (!dropdown) {
      if (take) query.take = take;
      if (skip) query.skip = skip;
    }

    const [items, total] = await Promise.all([
      this.repo.findAll<any>("fieldDictionary", query),
      this.repo.count<any>("fieldDictionary", where),
    ]);

    if (dropdown) {
      return {
        items: items.map((i) => ({
          id: i.id,
          label: i.label,
          name: i.name,
        })),
        total,
        page,
        totalPages: Math.ceil(total / limit),
        limit,
      };
    }

    const itemsWithProduct = (
      await Promise.all(
        items.map(async (item) => {
          try {
            let product: any = null;
            let subproduct: any = null;

            if (item.gProductId) {
              product = await this.grpcValidator.verify(
                "masters",
                "GetGeneralKeyValueStore",
                { id: item.gProductId },
                "general product",
                { returnData: true }
              );
            }

            if (item.gSubProductId) {
              subproduct = await this.grpcValidator.verify(
                "masters",
                "GetGeneralKeyValueStore",
                { id: item.gSubProductId },
                "general sub product",
                { returnData: true }
              );
            }

            return {
              ...item,
              product: product
                ? { id: product.id, keyName: product.keyName }
                : null,
              subproduct: subproduct
                ? { id: subproduct.id, keyName: subproduct.keyName }
                : null,
            };
          } catch (err) {
            this.logger.warn(
              {
                fieldDictionaryId: item.id,
                gProductId: item.gProductId,
                gSubProductId: item.gSubProductId,
                error: err.message,
              },
              "Skipping fieldDictionary due to gRPC failure"
            );
            return null; // 👈 skip only this row
          }
        })
      )
    ).filter(Boolean);

    return {
      items: itemsWithProduct,
      total: itemsWithProduct.length,
      page,
      totalPages: Math.ceil(itemsWithProduct.length / limit),
      limit,
    };
  }
}
