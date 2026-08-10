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
import { ApiRegistry, InsurerRegistry } from "./interface/api-registry.interface";
import { buildQueryOptions } from "@app/shared/utils/query-utils";
import { ApiEngineKeyValueStore } from "../api-engine-key-value-store/interface/api-engine-key-value-store.interface";
import { DynamicGrpcValidationService } from "@app/shared/grpc/validation/dynamic-grpc-validation.service";
import { safe } from "@app/shared/utils/safe-execute";

@Injectable()
export class ApiRegistryService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly grpcValidator: DynamicGrpcValidationService,
    private readonly auditHelper: AuditPublisher,
    private readonly repo: RepositoryService,

    @Inject("LOGGER") private readonly logger: Logger
  ) { }

  private mapApiRegistry(item: any) {
    if (!item) return null;

    return {
      id: item?.id,
      iRegistryId: item?.iRegistryId,
      name: item?.name,
      code: item?.code,
      description: item?.description,
      gProductId: item?.gProductId,
      gSubProductId: item?.gSubProductId,
      variantId: item?.variantId,
      apiStatusId: item?.apiStatusId,
      isActive: item?.isActive,
      createdBy: item?.createdBy,
      createdAt: item?.createdAt,
      updatedAt: item?.updatedAt,
      insurerRegistry: item?.insurerRegistry
        ? {
          id: item?.insurerRegistry?.id,
          name: item?.insurerRegistry?.name,
          code: item?.insurerRegistry?.code,
        }
        : null,

      productDetails: item.productDetails
        ? {
          id: item?.productDetails?.id,
          keyName: item?.productDetails?.keyName,
        }
        : null,
      apiStatus: item?.apiStatus ? {
        id: item?.apiStatus?.id,
        keyName: item?.apiStatus?.keyName

      } : null,
      subproductDetails: item?.subproductDetails
        ? {
          id: item?.subproductDetails?.id,
          keyName: item?.subproductDetails?.keyName,
        }
        : null,
    };
  }

  async createApiRegistry(
    payload: { meta?: any } & CreateApiRegistryDto
  ): Promise<any> {
    const { meta, ...dto } = payload;
    try {
      const [insurer, productData, subproductData, keyvaluestore, existingRegistry] =
        await Promise.all([
          this.repo.findFirst<InsurerRegistry>("insurerRegistry", {
            id: dto.iRegistryId,
            isDeleted: false,
          }),
          this.grpcValidator.verify(
            "masters",
            "GetGeneralKeyValueStore",
            { id: dto.gProductId },
            "product",
            { returnData: true }
          ),
          dto.gSubProductId
            ? this.grpcValidator.verify(
              "masters",
              "GetGeneralKeyValueStore",
              { id: dto.gSubProductId },
              "subproduct",
              { returnData: true }
            )
            : Promise.resolve(null),
          this.repo.findFirst<ApiEngineKeyValueStore>("apiEngineKeyValueStore", {
            id: dto.apiStatusId,
            isDeleted: false,
          }),
          this.repo.findFirst<ApiRegistry>("apiRegistry", {
            code: dto.code,
            iRegistryId: dto.iRegistryId,
            isDeleted: false,
          }),
        ]);

      // ✅ Validate results
      if (!insurer)
        throw ResponseFactory.notFound(ResponseMessages.API_REGISTRY.INSURER_NOT_FOUND);

      if (!productData)
        throw ResponseFactory.notFound(ResponseMessages.API_REGISTRY.PRODUCT_NOT_FOUND);

      if (dto.gSubProductId && !subproductData)
        throw ResponseFactory.notFound(ResponseMessages.API_REGISTRY.PRODUCT_NOT_FOUND);

      if (!keyvaluestore)
        throw ResponseFactory.notFound(ResponseMessages.KEY_VALUE.NOT_FOUND);

      if (existingRegistry)
        throw ResponseFactory.conflict(ResponseMessages.API_REGISTRY.ALREADY_EXISTS);

      const apiRegistry = await this.repo.create<ApiRegistry, Partial<ApiRegistry>>(
        "apiRegistry",
        {
          iRegistryId: dto.iRegistryId,
          name: dto.name,
          code: dto.code,
          gProductId: dto.gProductId,
          gSubProductId: dto.gSubProductId ?? undefined,
          variantId: dto.variantId ?? undefined,
          description: dto.description,
          apiStatusId: dto.apiStatusId,
          isActive: dto.isActive ?? true,
          createdBy: meta?.createdBy,
        }
      );

      this.logger.info(`Api Registry created successfully: ${apiRegistry.id}`);

      await this.auditHelper
        .log({
          entityTypeId: "apiRegistry",
          entityId: apiRegistry.id,
          actionDesc: "CREATE",
          sourceService: "api-engine-svc",
          severity: "INFO",
          fullBeforeData: null,
          deltaData: apiRegistry,
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: "DOMAIN",
        })
        .catch((err) => console.error("Audit log failed", err));

      return this.mapApiRegistry(apiRegistry);

    } catch (error) {
      if (error?.statusCode || error?.status) throw error;

      this.logger.error({
        action: "CREATE_API_REGISTRY_ERROR",
        error: error.message,
        stack: error.stack,
      });

      await this.auditHelper
        .log({
          entityTypeId: "apiRegistry",
          actionDesc: "CREATE",
          sourceService: "api-engine-svc",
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
          eventCategory: "DOMAIN",
        })
        .catch((err) => console.error("Audit log failed", err));

      throw ResponseFactory.internalError(error.message);
    }
  }

  async getApiRegistry(id: string, meta?: any) {
    try {
      const registry = await this.repo.findActiveById<any>("apiRegistry",
        id,
        undefined,
        { insurerRegistry: true, apiStatus: true }
      );

      if (!registry || registry.insurerRegistry?.isDeleted || registry.apiStatus?.isDeleted) {
        return ResponseFactory.notFound(
          ResponseMessages.API_REGISTRY.NOT_FOUND
        );
      }

      const [productData, subproductData] = await Promise.all([
        registry.gProductId ? safe(this.grpcValidator.verify(
          "masters",
          "GetGeneralKeyValueStore",
          { id: registry.gProductId },
          "product",
          { returnData: true }
        )) : null,
        registry.gSubProductId ? safe
          (this.grpcValidator.verify(
            "masters",
            "GetGeneralKeyValueStore",
            { id: registry.gSubProductId },
            "subproduct",
            { returnData: true }
          )) : null,
      ]);
      if (registry.gProductId && !productData) {
        return ResponseFactory.notFound(
          ResponseMessages.API_REGISTRY.NOT_FOUND
        );
      }
      if (registry.gSubProductId && !subproductData) {
        return ResponseFactory.notFound(
          ResponseMessages.API_REGISTRY.NOT_FOUND
        );
      }
      const responseData = {
        ...registry,
        productDetails: productData ?? null,
        subproductDetails: subproductData ?? null,
      };
      if (meta?.authorization) {
        await this.auditHelper.log({
          entityTypeId: 'apiRegistry',
          entityId: registry.id,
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
          .catch((err) => console.error("Audit log failed", err));
      }
      const mappedApiRegistry = this.mapApiRegistry(responseData);
      return mappedApiRegistry;
    } catch (error) {
      this.logger.error({
        action: "GET_API_REGISTRY_ERROR",
        error: error.message,
        stack: error.stack,
      });
      if (meta?.authorization) {
        await this.auditHelper.log({
          entityTypeId: 'apiRegistry',
          entityId: id,
          actionDesc: "VIEW",
          sourceService: 'api-engine-svc',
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
        })
          .catch((err) => console.error("Audit log failed", err));
      }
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
          entityTypeId: 'apiRegistry',
          entityId: updatedRegistry.id,
          actionDesc: "UPDATE",
          sourceService: 'api-engine-svc',
          severity: "INFO",
          fullBeforeData: existingRegistry,
          fullAfterData: updatedRegistry,
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: 'DOMAIN',
        })
        .catch((err) => console.error("Audit log failed", err));
      const mappedApiRegistry = this.mapApiRegistry(updatedRegistry);

      return mappedApiRegistry;
    } catch (error) {
      this.logger.error({
        action: "UPDATE_API_REGISTRY_ERROR",
        error: error.message,
        stack: error.stack,
      });

      await this.auditHelper
        .log({
          entityTypeId: 'apiRegistry',
          entityId: id,
          actionDesc: "UPDATE",
          sourceService: 'api-engine-svc',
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
        entityName: "apiRegistry",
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
        include: {
          insurerRegistry: true,
          apiStatus: true,
        },
      };

      const disablePagination = !page || !limit || limit <= 0;
      if (!dropdown && !disablePagination) {
        query.take = take;
        query.skip = skip;
      }

      const items = await this.repo.findAll<any>("apiRegistry", query);

      const validatedItems = (
        await Promise.all(
          items.map(async (item: any) => {
            if (
              !item.insurerRegistry ||
              item.insurerRegistry.isDeleted ||
              !item.apiStatus ||
              item.apiStatus.isDeleted
            ) {
              return null;
            }

            let product: any = null;
            let subproduct: any = null;

            try {
              if (item.gProductId) {
                product = await this.grpcValidator.verify(
                  "masters",
                  "GetGeneralKeyValueStore",
                  { id: item.gProductId },
                  "product",
                  { returnData: true }
                );
              }

              if (item.gSubProductId) {
                subproduct = await this.grpcValidator.verify(
                  "masters",
                  "GetGeneralKeyValueStore",
                  { id: item.gSubProductId },
                  "subproduct",
                  { returnData: true }
                );
              }
            } catch {
              return null;
            }

            if ((item.gProductId && !product) || (item.gSubProductId && !subproduct)) {
              return null;
            }

            return { item, product, subproduct };
          })
        )
      ).filter(Boolean) as { item: any; product: any; subproduct: any }[];

      const responseItems = dropdown
        ? validatedItems.map(({ item }) => ({
          id: item.id,
          name: item.name,
          code: item.code,
        }))
        : validatedItems.map(({ item, product, subproduct }) => ({
          id: item.id,
          name: item.name,
          code: item.code,
          description: item.description,
          iRegistryId: item.iRegistryId,
          gProductId: item.gProductId,
          gSubProductId: item.gSubProductId,
          variantId: item.variantId,
          apiStatusId: item.apiStatusId,
          isActive: item.isActive,
          createdBy: item.createdBy,
          createdAt: item.createdAt,
          updatedAt: item.updatedAt,
          insurerRegistry: item.insurerRegistry
            ? {
              id: item.insurerRegistry.id,
              gInsurerId: item.insurerRegistry.gInsurerId,
              lastCheckedAt: item.insurerRegistry.lastCheckedAt,
            }
            : null,
          apiStatus: item.apiStatus
            ? {
              id: item.apiStatus.id,
              keyName: item.apiStatus.keyName,
            }
            : null,
          productDetails: product ? { id: product.id, keyName: product.keyName } : null,
          subproductDetails: subproduct ? { id: subproduct.id, keyName: subproduct.keyName } : null,
        }));

      const total = responseItems.length;
      const mappedItems = responseItems?.map(item => this.mapApiRegistry(item)) ?? [];
      return {
        items: mappedItems,
        total,
        page,
        limit,
        totalPages: limit > 0 ? Math.ceil(total / limit) : 1,
      };
    } catch (error) {
      this.logger.error(
        {
          action: "LIST_API_REGISTRY_ERROR",
          error: error.message,
          stack: error.stack,

        },
        "Error occurred while listing api registry"
      );

      throw error;
    }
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
          entityTypeId: 'apiRegistry',
          entityId: foundIds.join(","),
          actionDesc: "DELETE",
          sourceService: 'api-engine-svc',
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
          entityTypeId: 'apiRegistry',
          entityId: Array.isArray(ids) ? ids.join(",") : ids,
          actionDesc: "DELETE",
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
          this.logger.error({ action: "AUDIT_LOG_FAILED", error: err.message })
        );

      throw error;
    }
  }


}
