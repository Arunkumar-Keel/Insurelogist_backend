import { RepositoryService } from "@app/shared/repositories/prisma.respository";
import { Inject, Injectable } from "@nestjs/common";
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
  constructor(
    private readonly repo: RepositoryService,
    private readonly grpcValidator: DynamicGrpcValidationService,
    private readonly auditHelper: AuditPublisher,
    @Inject("LOGGER") private readonly logger: Logger
  ) { }

  private fieldDictionaryResponse(item) {
    return {
      id: item?.id,
      name: item?.name,
      label: item?.label,
      dataTypeId: item?.dataTypeId,
      constraints: item?.constraints,
      widgetTypeId: item?.widgetTypeId,
      widgetOptions: item?.widgetOptions,
      fieldCategoryId: item?.fieldCategoryId,
      isRequired: item?.isRequired,
      gProductId: item?.gProductId,
      description: item?.description,
      isActive: item?.isActive,
      createdAt: item?.createdAt,
      updatedAt: item?.updatedAt,
      widgetType: item?.widgetType ? {
        id: item?.widgetType?.id,
        keyName: item?.widgetType?.keyName,
        categoryId: item?.widgetType?.categoryId,

      } : null,
      fieldCategory: item?.fieldCategory ? {
        id: item?.fieldCategory?.id,
        keyName: item?.fieldCategory?.keyName,
        categoryId: item?.fieldCategory?.categoryId,
      } : null,
      dataType: item?.dataType ? {
        id: item?.dataType?.id,
        keyName: item?.dataType?.keyName,
        categoryId: item?.dataType?.categoryId,
      } : null,
      product: item?.product ? {
        id: item?.product?.id,
        keyName: item?.product?.keyName,
        categoryId: item?.product?.categoryId,
      } : null,
      gSubProductId: item?.gSubProductId,
      subproduct: item?.subproduct ? {
        id: item?.subproduct?.id,
        keyName: item?.subproduct?.keyName,
        categoryId: item?.subproduct?.categoryId,
      } : null,
      dataSourceType: item?.dataSourceType,
      dataSourceConfig: item?.dataSourceConfig,
    }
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

      if (dto.gSubProductId) {
        const subproduct = await this.grpcValidator.verify(
          "masters",
          "getGeneralKeyValueStore",
          { id: dto.gSubProductId },
          "general sub product",
          { returnData: true }
        );

        if (!subproduct) {
          this.logger.warn(
            {
              action: "CREATE_FIELD_DICTIONARY_SUB_PRODUCT_NOT_FOUND",
              gSubProductId: dto.gSubProductId,
            },
            "Sub Product not found for Field Dictionary creation"
          );

          return ResponseFactory.notFound(
            ResponseMessages.FIELD_DICTIONARY.PRODUCT_NOT_FOUND
          );
        }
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
        dataSourceType: dto.dataSourceType,
        dataSourceConfig: dto.dataSourceConfig,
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
          entityTypeId: 'fieldDictionary',
          entityId: newField.id,
          actionDesc: "CREATE",
          sourceService: 'api-engine-svc',
          severity: "INFO",
          fullAfterData: newField,
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: 'DOMAIN',
        })
        .catch((err) =>
          this.logger.error({
            action: "AUDIT_LOG_FAILED",
            error: err.message,
          })
        );

      return this.fieldDictionaryResponse(newField);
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
          entityTypeId: 'fieldDictionary',
          actionDesc: "CREATE",
          sourceService: 'api-engine-svc',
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
      const field = await this.repo.findActiveById<FieldDictionary>(
        "fieldDictionary",
        id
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

      if (
        (field?.dataTypeId && !dataType) ||
        (field?.widgetTypeId && !widgetType) ||
        (field?.fieldCategoryId && !fieldCategory)
      ) {
        return ResponseFactory.notFound(`KeyValue dependency missing for FieldDictionary: ${id}`);
      }

      const [product, subproduct] = await Promise.all([
        field.gProductId
          ? safe(
            this.grpcValidator.verify(
              "masters",
              "GetGeneralKeyValueStore",
              { id: field.gProductId },
              "product",
              { returnData: true }
            )
          )
          : null,
        field.gSubProductId
          ? safe(
            this.grpcValidator.verify(
              "masters",
              "GetGeneralKeyValueStore",
              { id: field.gSubProductId },
              "subproduct",
              { returnData: true }
            )
          )
          : null,
      ]);
      if ((field.gProductId && !product) || (field.gSubProductId && !subproduct)) {
        return ResponseFactory.notFound(
          ResponseMessages.FIELD_DICTIONARY.NOT_FOUND
        );
      }

      const responseData = {
        ...field,
        product: product ?? null,
        subproduct: subproduct ?? null,
        dataType,
        widgetType,
        fieldCategory,
      };
      let result = this.fieldDictionaryResponse(responseData);

      if (meta?.authorization) {
        await this.auditHelper.log({
          entityTypeId: 'fieldDictionary',
          entityId: id,
          actionDesc: "VIEW",
          sourceService: 'api-engine-svc',
          severity: "INFO",
          fullBeforeData: null,
          deltaData: responseData,
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: 'DOMAIN',
        })
          .catch((err) =>
            this.logger.error({
              action: "AUDIT_LOG_FAILED",
              error: err.message,
            })
          );
      }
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
      if (meta?.authorization) {
        await this.auditHelper.log({
          entityTypeId: 'fieldDictionary',
          entityId: id,
          actionDesc: "VIEW",
          sourceService: 'api-engine-svc',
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
        })
          .catch((err) =>
            this.logger.error({
              action: "AUDIT_LOG_FAILED",
              error: err.message,
            })
          );
      }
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
          dataSourceType: dto.dataSourceType ?? existing.dataSourceType,
          dataSourceConfig: dto.dataSourceConfig ?? existing.dataSourceConfig,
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
      let responsedata = this.fieldDictionaryResponse(result)
      await this.auditHelper
        .log({
          entityTypeId: 'fieldDictionary',
          entityId: id,
          actionDesc: "UPDATE",
          sourceService: 'api-engine-svc',
          severity: "INFO",
          fullAfterData: result,
          fullBeforeData: existing,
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

      this.logger.info(
        { action: "UPDATE_FIELD_DICTIONARY_SUCCESS", id },
        "Field Dictionary updated successfully"
      );

      return responsedata;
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
        entityTypeId: 'fieldDictionary',
        entityId: id,
        actionDesc: "UPDATE",
        sourceService: 'api-engine-svc',
        severity: "ERROR",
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

  async deleteFieldDictionary(ids: string[] | string, meta?: any) {
    try {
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
        this.logger.warn(
          { action: 'DELETE_FIELD_DICTIONARY_NOT_FOUND', notFoundIds },
          'Some Field Dictionary IDs not found or already deleted'
        );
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
      await this.auditHelper.log({
        entityTypeId: 'fieldDictionary',
        entityId: foundIds.join(','),
        actionDesc: 'DELETE',
        sourceService: 'api-engine-svc',
        severity: 'INFO',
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
        { action: 'DELETE_FIELD_DICTIONARY_SUCCESS', deletedIds: foundIds },
        `Deleted ${foundIds.length} Field Dictionary successfully`
      );
      return ResponseFactory.success(
        { deletedIds: foundIds },
        ResponseMessages.FIELD_DICTIONARY.DELETE_SUCCESS ||
        "Field Dictionary deleted successfully."
      );
    } catch (error) {
      this.logger.error(
        { action: 'DELETE_FIELD_DICTIONARY_ERROR', ids, error: error.message, stack: error.stack },
        'Error occurred while deleting field dictionary'
      );

      await this.auditHelper.log({
        entityTypeId: 'fieldDictionary',
        entityId: Array.isArray(ids) ? ids.join(',') : ids,
        actionDesc: 'DELETE',
        sourceService: 'api-engine-svc',
        severity: 'ERROR',
        metadata: { error: error.message, stack: error.stack },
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

      throw error;
    }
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

    const { where, orderBy, take, skip } = buildQueryOptions({
      entityName: "fieldDictionary", 
      filters,
      searchTerm,
      sortBy,
      sortOrder,
      page,
      limit,
      dropdown: false,
      deletedField: "isDeleted",
    });

    where.isDeleted = false;

    const query: any = {
      where,
      orderBy,
      skip,
      take,
      include: {
        dataType: true,
        widgetType: true,
        fieldCategory: true,
      },
    };

    const [items, totalItems] = await Promise.all([
      this.repo.findAll<FieldDictionary>("fieldDictionary", query),
      this.repo.count<FieldDictionary>("fieldDictionary", where),
    ]);

    const validatedItems = (
      await Promise.all(
        items.map(async (item) => {
          try {
            const [product, subproduct] = await Promise.all([
              item.gProductId
                ? safe(
                    this.grpcValidator.verify(
                      "masters",
                      "GetGeneralKeyValueStore",
                      { id: item.gProductId },
                      "general product",
                      { returnData: true }
                    )
                  )
                : null,
              item.gSubProductId
                ? safe(
                    this.grpcValidator.verify(
                      "masters",
                      "GetGeneralKeyValueStore",
                      { id: item.gSubProductId },
                      "general sub product",
                      { returnData: true }
                    )
                  )
                : null,
            ]);

            if (
              (item.gProductId && !product) ||
              (item.gSubProductId && !subproduct)
            ) {
              return null;
            }

            /**  SINGLE RESPONSE FORMAT */
            return this.fieldDictionaryResponse({
              ...item,
              product,
              subproduct,
            });
          } catch (err) {
            this.logger.warn(
              { fieldDictionaryId: item.id, error: err.message },
              "Skipping fieldDictionary due to validation error"
            );
            return null;
          }
        })
      )
    ).filter(Boolean);

    const responseItems = dropdown
      ? validatedItems.map((i) => ({
          id: i?.id,
          name: i?.name,
          label: i?.label,
        }))
      : validatedItems;
      const mappedItems = responseItems?.map(item => this.fieldDictionaryResponse(item)) ?? [];

    return {
      items: mappedItems,
      totalItems,
      page,
      limit,
      totalPages: limit > 0 ? Math.ceil(totalItems / limit) : 1,
    };
  } catch (error) {
    this.logger.error(
      {
        action: "LIST_FIELD_DICTIONARY_ERROR",
        error: error.message,
        stack: error.stack,
      },
      "Error occurred while listing field dictionary"
    );
    throw error;
  }
}



}
