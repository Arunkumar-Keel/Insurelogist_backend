import { AuditPublisher } from "@app/shared/audit-log/audit-publisher";
import { RepositoryService } from "@app/shared/repositories/prisma.respository";
import { Inject, Injectable } from "@nestjs/common";
import type { Logger } from "pino";
import { PrismaService } from "../prisma-service/prisma.service";
import { ResponseFactory } from "@app/shared";
import { ResponseMessages } from "@app/shared/utils/response-messages";
import {
  CreateApiRegistryDto,
  UpdateApiRegistryDto,
} from "./dto/api-registry.dto";
import { ApiRegistry } from "./interface/api-registry.interface";
import { InsurerRegistry } from "./interface/api-registry.interface";
import { buildQueryOptions } from "@app/shared/utils/query-utils";
import { ApiEngineKeyValueStore } from "../api-engine-key-value-store/interface/api-engine-key-value-store.interface";
import { DynamicGrpcValidationService } from "@app/shared/grpc/validation/dynamic-grpc-validation.service";

@Injectable()
export class ApiRegistryService {
  private readonly repo: RepositoryService;
  constructor(
    private readonly prisma: PrismaService,
    private readonly grpcValidator: DynamicGrpcValidationService,
    private readonly auditHelper: AuditPublisher,
    @Inject("LOGGER") private readonly logger: Logger
  ) {
    this.repo = new RepositoryService(prisma);
  }

  async createApiRegistry(
    payload: { meta?: any } & CreateApiRegistryDto
  ): Promise<any> {
    const { meta, ...dto } = payload;
    try {
      const insurer = await this.repo.findFirst<InsurerRegistry>(
        "insurerRegistry",
        { id: dto.iRegistryId, isDeleted: false }
      );

      if (!insurer) {
        return ResponseFactory.notFound(
          ResponseMessages.API_REGISTRY.INSURER_NOT_FOUND
        );
      }
      const productData = await this.grpcValidator.verify(
        "masters",
        "GetGeneralKeyValueStore",
        { id: dto.gProductId },
        "product",
        { returnData: true }
      );

      if (!productData) {
        return ResponseFactory.notFound(
          ResponseMessages.API_REGISTRY.PRODUCT_NOT_FOUND
        );
      }
      const subproductData = await this.grpcValidator.verify(
        "masters",
        "GetGeneralKeyValueStore",
        { id: dto.gSubProductId },
        "subproduct",
        { returnData: true }
      );

      if (!subproductData) {
        return ResponseFactory.notFound(
          ResponseMessages.API_REGISTRY.PRODUCT_NOT_FOUND
        );
      }
      const keyvaluestore = await this.repo.findFirst<ApiEngineKeyValueStore>(
        "apiEngineKeyValueStore",
        { id: dto.apiStatusId, isDeleted: false }
      );

      if (!keyvaluestore) {
        return ResponseFactory.notFound(ResponseMessages.KEY_VALUE.NOT_FOUND);
      }
      const existingRegistry = await this.repo.findFirst<ApiRegistry>(
        "apiRegistry",
        { code: dto.code, iRegistryId: dto.iRegistryId, isDeleted: false }
      );

      if (existingRegistry) {
        return ResponseFactory.conflict(
          ResponseMessages.API_REGISTRY.ALREADY_EXISTS
        );
      }
      const newSchemaBinding = await this.repo.create<
        ApiRegistry,
        Partial<ApiRegistry>
      >("apiRegistry", {
        iRegistryId: dto.iRegistryId,
        name: dto.name,
        code: dto.code,
        gProductId: dto.gProductId,
        gSubProductId: dto.gSubProductId,
        description: dto.description,
        apiStatusId: dto.apiStatusId,
        isActive: dto.isActive ?? true,
        createdBy: meta?.createdBy,
      });

      this.logger.info(
        `Api Registry created successfully: ${newSchemaBinding.id}`
      );
      await this.auditHelper
        .log({
          entityId: newSchemaBinding.id,
          actionDesc: "CREATE",
          sourceService: "api-engine-service",
          severity: "INFO",
          fullBeforeData: null,
          fullAfterData: newSchemaBinding,
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
        })
        .catch((err) => console.error("Audit log failed", err));

      return newSchemaBinding;
    } catch (error) {
      this.logger.error({
        action: "CREATE_API_REGISTRY_ERROR",
        error: error.message,
        stack: error.stack,
      });

      await this.auditHelper
        .log({
          actionDesc: "CREATE",
          sourceService: "api-engine-service",
          severity: "ERROR",
          fullBeforeData: null,
          fullAfterData: null,
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
        })
        .catch((err) => console.error("Audit log failed", err));

      throw error;
    }
  }

  async getApiRegistry(id: string, meta?: any) {
    try {
      const registry = await this.repo.findFirst<ApiRegistry>("apiRegistry", {
        id,
        isDeleted: false,
      });

      if (!registry) {
        return ResponseFactory.notFound(
          ResponseMessages.API_REGISTRY.NOT_FOUND
        );
      }

      const insurerDetails = await this.repo.findFirst<any>("insurerRegistry", {
        id: registry.iRegistryId,
        isDeleted: false,
      });

      const productData =
        (await this.grpcValidator.verify(
          "masters",
          "GetGeneralKeyValueStore",
          { id: registry.gProductId },
          "product",
          { returnData: true }
        )) || null;
      const subproductData =
        (await this.grpcValidator.verify(
          "masters",
          "GetGeneralKeyValueStore",
          { id: registry.gSubProductId },
          "subproduct",
          { returnData: true }
        )) || null;
      const apiStatusDetails =
        await this.repo.findFirst<ApiEngineKeyValueStore>(
          "apiEngineKeyValueStore",
          { id: registry.apiStatusId, isDeleted: false }
        );
      const responseData = {
        ...registry,
        insurerDetails: insurerDetails ?? null,
        productDetails: productData ?? null,
        subproductDetails: subproductData ?? null,
        apiStatusDetails: apiStatusDetails ?? null,
      };
      await this.auditHelper
        .log({
          entityId: registry.id,
          actionDesc: "VIEW",
          sourceService: "api-engine-service",
          severity: "INFO",
          fullBeforeData: null,
          fullAfterData: responseData,
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
        })
        .catch((err) => console.error("Audit log failed", err));

      return responseData;
    } catch (error) {
      this.logger.error({
        action: "GET_API_REGISTRY_ERROR",
        error: error.message,
        stack: error.stack,
      });

      await this.auditHelper
        .log({
          actionDesc: "VIEW",
          sourceService: "api-engine-service",
          severity: "ERROR",
          fullBeforeData: null,
          fullAfterData: null,
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
        })
        .catch((err) => console.error("Audit log failed", err));

      throw error;
    }
  }

  async updateApiRegistry(id: string, dto: UpdateApiRegistryDto, meta?: any) {
    try {
      const existingRegistry = await this.repo.findFirst<ApiRegistry>(
        "apiRegistry",
        { id, isDeleted: false }
      );

      if (!existingRegistry) {
        return ResponseFactory.notFound(
          ResponseMessages.API_REGISTRY.NOT_FOUND
        );
      }

      if (dto.iRegistryId) {
        const insurer = await this.repo.findFirst<InsurerRegistry>(
          "insurerRegistry",
          { id: dto.iRegistryId, isDeleted: false }
        );

        if (!insurer) {
          return ResponseFactory.notFound(
            ResponseMessages.API_REGISTRY.INSURER_NOT_FOUND
          );
        }
      }
      if (dto.apiStatusId) {
        const apiStatus = await this.repo.findFirst<ApiEngineKeyValueStore>(
          "apiEngineKeyValueStore",
          { id: dto.apiStatusId, isDeleted: false }
        );

        if (!apiStatus) {
          return ResponseFactory.notFound(ResponseMessages.KEY_VALUE.NOT_FOUND);
        }
      }
      if (dto.gProductId) {
        const productData = await this.grpcValidator.verify(
          "masters",
          "GetGeneralKeyValueStore",
          { id: dto.gProductId },
          "product",
          { returnData: true }
        );

        if (!productData) {
          return ResponseFactory.notFound(
            ResponseMessages.API_REGISTRY.PRODUCT_NOT_FOUND
          );
        }
      }
      if (dto.gSubProductId) {
        const subproductData = await this.grpcValidator.verify(
          "masters",
          "GetGeneralKeyValueStore",
          { id: dto.gSubProductId },
          "product",
          { returnData: true }
        );

        if (!subproductData) {
          return ResponseFactory.notFound(
            ResponseMessages.API_REGISTRY.PRODUCT_NOT_FOUND
          );
        }
      }

      if (dto.code && dto.iRegistryId) {
        const duplicate = await this.repo.findFirst<ApiRegistry>(
          "apiRegistry",
          {
            code: dto.code,
            iRegistryId: dto.iRegistryId,
            isDeleted: false,
          }
        );

        if (duplicate && duplicate.id !== id) {
          return ResponseFactory.conflict(
            ResponseMessages.API_REGISTRY.ALREADY_EXISTS
          );
        }
      }

      const updatedRegistry = await this.repo.update<
        ApiRegistry,
        Partial<ApiRegistry>
      >(
        "apiRegistry",
        { id },
        {
          ...dto,
          updatedBy: meta?.updatedBy,
        }
      );

      this.logger.info(
        `Api Registry updated successfully: ${updatedRegistry.id}`
      );

      await this.auditHelper
        .log({
          entityId: updatedRegistry.id,
          actionDesc: "UPDATE",
          sourceService: "api-engine-service",
          severity: "INFO",
          fullBeforeData: existingRegistry,
          fullAfterData: updatedRegistry,
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
        })
        .catch((err) => console.error("Audit log failed", err));

      return updatedRegistry;
    } catch (error) {
      this.logger.error({
        action: "UPDATE_API_REGISTRY_ERROR",
        error: error.message,
        stack: error.stack,
      });

      await this.auditHelper
        .log({
          actionDesc: "UPDATE",
          sourceService: "api-engine-service",
          severity: "ERROR",
          fullBeforeData: null,
          fullAfterData: null,
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
        })
        .catch((err) => console.error("Audit log failed", err));

      throw error;
    }
  }

  async listApiRegistry(pagination: {
    page?: number;
    limit?: number;
    filters?: Record<string, any>;
    sortBy?: string;
    sortOrder?: "asc" | "desc";
    searchTerm?: string;
  }) {
    const {
      page = 1,
      limit = 10,
      filters = {},
      sortBy,
      sortOrder,
      searchTerm,
    } = pagination;
    const dropdown =
      filters.filters?.dropdown === "true" ||
      filters.filters?.dropdown === true;
    let actualSearchTerm =
      searchTerm || filters.searchTerm || filters.filters?.searchTerm;
    if (
      actualSearchTerm === "undefined" ||
      actualSearchTerm === "" ||
      actualSearchTerm === null
    ) {
      actualSearchTerm = undefined;
    }

    const { where, orderBy, take, skip, select } = buildQueryOptions({
      entityName: "apiregistry",
      filters: filters,
      searchTerm: actualSearchTerm,
      sortBy,
      sortOrder,
      page,
      limit,
      dropdown,
      deletedField: "isDeleted",
    });

    const flatWhere: Record<string, any> = { ...where };
    if ("filters" in flatWhere) {
      Object.assign(flatWhere, flatWhere.filters);
      delete flatWhere.filters;
    }
    if (flatWhere.dropdown !== undefined) delete flatWhere.dropdown;
    if (flatWhere.isDeleted === undefined) flatWhere.isDeleted = false;

    Object.keys(flatWhere).forEach((key) => {
      const value = flatWhere[key];
      if (
        value === undefined ||
        value === null ||
        value === "" ||
        value === "undefined"
      ) {
        delete flatWhere[key];
        return;
      }

      if (value === "true") flatWhere[key] = true;
      else if (value === "false") flatWhere[key] = false;
    });
    delete flatWhere.searchTerm;

    const query: any = { where: flatWhere, orderBy };
    if (select) query.select = select;
    if (!dropdown) {
      query.skip = skip;
      query.take = take;
    }

    // fetch main registry items
    const [items, total] = await Promise.all([
      this.repo.findAll<any>("apiRegistry", query),
      this.repo.count<any>("apiRegistry", flatWhere),
    ]);
    const apiStatusIds = items.map((i) => i.apiStatusId).filter(Boolean);

    const apiStatusDetails = apiStatusIds.length
      ? await this.repo.findAll<ApiEngineKeyValueStore>(
          "apiEngineKeyValueStore",
          {
            where: { id: { in: apiStatusIds }, isDeleted: false },
          }
        )
      : [];

    const apiStatusMap = Object.fromEntries(
      apiStatusDetails.map((stat) => [stat.id, stat])
    );
    // Fetch insurer details
    const insurerIds = items.map((i) => i.iRegistryId).filter(Boolean);
    const insurerDetails = insurerIds.length
      ? await this.repo.findAll<any>("insurerRegistry", {
          where: { id: { in: insurerIds }, isDeleted: false },
        })
      : [];

    const insurerMap = Object.fromEntries(
      insurerDetails.map((ins) => [ins.id, ins])
    );

    // Fetch product details via gRPC (like getApiRegistry)
    const productIds = items.map((i) => i.gProductId).filter(Boolean);
    const productDetailsMap: Record<string, any> = {};
    for (const pid of productIds) {
      const productData =
        (await this.grpcValidator.verify(
          "masters",
          "GetGeneralKeyValueStore",
          { id: pid },
          "product",
          { returnData: true }
        )) || null;
      productDetailsMap[pid] = productData;
    }
    const subproductIds = items.map((i) => i.gSubProductId).filter(Boolean);
    const subproductDetailsMap: Record<string, any> = {};
    for (const pid of productIds) {
      const subproductData =
        (await this.grpcValidator.verify(
          "masters",
          "GetGeneralKeyValueStore",
          { id: pid },
          "product",
          { returnData: true }
        )) || null;
      subproductDetailsMap[pid] = subproductData;
    }

    const formattedItems = items.map((item) => ({
      ...item,
      insurerDetails: insurerMap[item.iRegistryId] ?? null,
      productDetails: productDetailsMap[item.gProductId] ?? null,
      subproductDetails: subproductDetailsMap[item.gSubProductId] ?? null,
      apiStatusDetails: apiStatusMap[item.apiStatusId] ?? null,
    }));

    return {
      items: formattedItems,
      total,
      page,
      totalPages: Math.ceil(total / limit),
      limit,
    };
  }

  async deleteApiRegistry(ids: string[] | string, meta?: any) {
    try {
      const idArray = Array.isArray(ids)
        ? ids.filter(Boolean)
        : [ids].filter(Boolean);

      const existingApiRegistry = await this.repo.findAll<ApiRegistry>(
        "apiRegistry",
        { where: { id: { in: idArray }, isDeleted: false } }
      );

      if (!existingApiRegistry.length) {
        return ResponseFactory.notFound(
          ResponseMessages.API_REGISTRY.NOT_FOUND
        );
      }

      const foundIds = existingApiRegistry.map((a) => a.id);
      const notFoundIds = idArray.filter((id) => !foundIds.includes(id));

      if (notFoundIds.length > 0) {
        this.logger.warn(
          { action: "DELETE_API_REGISTRY_NOT_FOUND", notFoundIds },
          "Some API Registry IDs not found or already deleted"
        );

        return ResponseFactory.notFound(
          `API Registry IDs ${notFoundIds.join(", ")} not found or already deleted.`
        );
      }

      await this.prisma.$transaction(async (tx) => {
        await tx.apiRegistry.updateMany({
          where: { id: { in: foundIds } },
          data: {
            isDeleted: true,
            isActive: false,
            deletedAt: new Date(),
            deletedBy: meta?.createdBy,
          },
        });

        await this.auditHelper.log({
          entityId: foundIds.join(","),
          actionDesc: "DELETE",
          sourceService: "api-engine-service",
          severity: "INFO",
          fullAfterData: { deletedIds: foundIds },
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
        });
      });

      this.logger.info(
        { action: "DELETE_API_REGISTRY_SUCCESS", deletedIds: foundIds },
        `Deleted ${foundIds.length} API registries successfully`
      );
    } catch (error) {
      this.logger.error(
        {
          action: "DELETE_API_REGISTRY_ERROR",
          ids,
          error: error.message,
          stack: error.stack,
        },
        "Error occurred while deleting API Registries"
      );

      await this.auditHelper
        .log({
          entityId: Array.isArray(ids) ? ids.join(",") : ids,
          actionDesc: "DELETE",
          sourceService: "api-engine-service",
          severity: "ERROR",
          metadata: { error: error.message, stack: error.stack },
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
        })
        .catch((err) =>
          this.logger.error({ action: "AUDIT_LOG_FAILED", error: err.message })
        );

      throw error;
    }
  }
}
