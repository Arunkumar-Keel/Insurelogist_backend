import { Inject, Injectable } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import {
  CreateInsurerDiscountDto,
  UpdateInsurerDiscountDto,
} from "./dto/insurer-discount.dto";
import { buildQueryOptions } from "@app/shared/utils/query-utils";
import { AuditPublisher } from "@app/shared/audit-log/audit-publisher";
import type { Logger } from "pino";
import { RepositoryService } from "@app/shared/repositories/prisma.respository";
import { ResponseFactory } from "@app/shared";
import { DynamicGrpcValidationService } from "@app/shared/grpc/validation/dynamic-grpc-validation.service";

@Injectable()
export class InsurerDiscountService {

  constructor(
    private readonly prisma: PrismaService,
    private readonly repo: RepositoryService,
    private readonly grpcValidator: DynamicGrpcValidationService,
    private readonly auditHelper: AuditPublisher,
    @Inject("LOGGER") private readonly logger: Logger
  ) { }

  async createInsurerDiscount(
    payload: { meta?: any } & CreateInsurerDiscountDto
  ) {
    const { meta, ...dto } = payload;
    try {
      const [insurer, discount, product, policyType] = await Promise.all([
        this.grpcValidator.verify(
          "masters",
          "GetInsurer",
          { id: dto.gInsurerId },
          "insurer master",
          { returnData: true }
        ),
        this.grpcValidator.verify(
          "masters",
          "GetGeneralDiscount",
          { id: dto.gDiscountId },
          "general discount",
          { returnData: true }
        ),
        this.grpcValidator.verify(
          "masters",
          "GetGeneralKeyValueStore",
          { id: dto.gProductId },
          "general product",
          { returnData: true }
        ),
        this.grpcValidator.verify(
          "masters",
          "GetGeneralKeyValueStore",
          { id: dto.gPolicyTypeId },
          "general policy type",
          { returnData: true }
        ),
      ]);

      const result = await this.prisma.$transaction(async (tx) => {
        const create = await tx.insurerDiscount.create({
          data: {
            name: dto.name,
            code: dto.code,
            gInsurerId: dto.gInsurerId,
            gDiscountId: dto.gDiscountId,
            isActive: dto.isActive ?? true,
            createdBy: dto.createdBy,
          },
        });

        const discountMap = await tx.insurerDiscountMap.create({
          data: {
            gProductId: dto.gProductId,
            gPolicyTypeId: dto.gPolicyTypeId,
            iDiscountId: create.id,
            isActive: true,
            createdBy: dto.createdBy,
          },
        });

        this.logger.info(
          { action: "CREATE_DISCOUNT_SUCCESS", discountId: create.id },
          "Discount created successfully"
        );

        await this.auditHelper
          .log({
            entityTypeId: 'insurerDiscount',
            entityId: create.id,
            actionDesc: "CREATE",
            sourceService: "motor-insurance-svc",
            severity: "INFO",
            deltaData: { ...create, mapping: discountMap },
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

        return { discount: create, mapping: discountMap };
      });

      return {
        ...result.discount,
        gInsurerName: insurer?.companyName || null,
        gDiscountName: discount?.name || null,
        gProductId: result.mapping.gProductId,
        gProductName: product?.keyName || null,
        gPolicyTypeId: result.mapping.gPolicyTypeId,
        gPolicyTypeName: policyType?.keyName || null,
      };
    } catch (error: any) {
      this.logger.error(
        {
          action: "CREATE_DISCOUNT_ERROR",
          error: error.message,
          stack: error.stack,
        },
        "Error occurred while creating discount"
      );

      await this.auditHelper
        .log({
          entityTypeId: 'insurerDiscount',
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
        })
        .catch((err) =>
          this.logger.error({ action: "AUDIT_LOG_FAILED", error: err.message })
        );

      if (error.code === "P2002") {
        throw ResponseFactory.conflict(
          "Duplicate discount name, code, or mapping already exists"
        );
      }
      ResponseFactory.internalError(
        error.message || "Failed to create insurer discount"
      );
    }
  }

  async getInsurerDiscount(id: string, meta?: any) {
    try {
      const discount: any = await this.repo.findActiveById(
        "insurerDiscount",
        id,
        undefined,
        {
          mappings: {
            where: { isDeleted: false },
            take: 1,
          },
        }
      );

      if (!discount) {
        return ResponseFactory.notFound(`Discount with ID ${id} not found`);
      }

      this.logger.info({ action: "GET_DISCOUNT_SUCCESS", discountId: id });
      const enriched = await this.enrichWithNames(discount);
      if (enriched.gProductId && !enriched.gProductName) {
        return ResponseFactory.notFound(`Discount with ID ${id} not found`);
      }

      if (enriched.gPolicyTypeId && !enriched.gPolicyTypeName) {
        return ResponseFactory.notFound(`Discount with ID ${id} not found`);
      }
      if (enriched.gInsurerId && !enriched.gInsurerName) {
        return ResponseFactory.notFound(`Discount with ID ${id} not found`);
      }
      if (enriched.gDiscountId && !enriched.gDiscountName) {
        return ResponseFactory.notFound(`Discount with ID ${id} not found`);
      }
      if (meta?.authorization) {
        await this.auditHelper.log({
          entityTypeId: 'insurerDiscount',
          entityId: discount.id,
          actionDesc: "VIEW",
          sourceService: "motor-insurance-svc",
          severity: "INFO",
          deltaData: discount,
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
      return this.enrichWithNames(discount);
    } catch (error) {
      this.logger.error({
        action: "GET_GENERAL_DISCOUNT_FAILED",
        id,
        meta,
        error: error.message,
      });
      if (meta?.authorization) {
        await this.auditHelper.log({
          entityTypeId: 'insurerDiscount',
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
          .catch((err) =>
            this.logger.error({ action: "AUDIT_LOG_FAILED", error: err.message })
          );
      }
      throw error;
    }
  }
async getInsurerDiscounts(
  gDiscountId: string,
  gInsurerId: string,
  meta?: any,
) {
  try {
    console.log(gDiscountId, gInsurerId, "GetInsurerDiscounts");
   const discount: any = await this.repo.findFirst(
  "insurerDiscount",
  {
    gDiscountId,
    gInsurerId,
    isDeleted: false,
  },
  undefined,
  {
    mappings: {
      where: { isDeleted: false },
      take: 1,
    },
  }
);
    if (!discount) {
      return ResponseFactory.notFound(
        `Discount not found for gDiscountId ${gDiscountId} and gInsurerId ${gInsurerId}`,
      );
    }

    this.logger.info({
      action: "GET_DISCOUNT_SUCCESS",
      gDiscountId,
      gInsurerId,
    });

    const enriched = await this.enrichWithNames(discount);
console.log(enriched, "EnrichedDiscount");
    if (enriched.gProductId && !enriched.gProductName) {
      return ResponseFactory.notFound(`Product not found`);
    }

    if (enriched.gPolicyTypeId && !enriched.gPolicyTypeName) {
      return ResponseFactory.notFound(`Policy type not found`);
    }

    if (enriched.gInsurerId && !enriched.gInsurerName) {
      return ResponseFactory.notFound(`Insurer not found`);
    }

    if (enriched.gDiscountId && !enriched.gDiscountName) {
      return ResponseFactory.notFound(`Discount not found`);
    }

    if (meta?.authorization) {
      await this.auditHelper
        .log({
          entityTypeId: "insurerDiscount",
          entityId: discount.id,
          actionDesc: "VIEW",
          sourceService: "motor-insurance-svc",
          severity: "INFO",
          deltaData: discount,
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: "DOMAIN",
        })
        .catch((err) =>
          this.logger.error({
            action: "AUDIT_LOG_FAILED",
            error: err.message,
          }),
        );
    }

    return enriched;
  } catch (error) {
    this.logger.error({
      action: "GET_INSURER_DISCOUNT_FAILED",
      gDiscountId,
      gInsurerId,
      meta,
      error: error.message,
    });

    if (meta?.authorization) {
      await this.auditHelper
        .log({
          entityTypeId: "insurerDiscount",
          entityId: gDiscountId,
          actionDesc: "VIEW",
          sourceService: "motor-insurance-svc",
          severity: "ERROR",
          metadata: {
            error: error.message,
            stack: error.stack,
          },
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: "DOMAIN",
        })
        .catch((err) =>
          this.logger.error({
            action: "AUDIT_LOG_FAILED",
            error: err.message,
          }),
        );
    }

    throw error;
  }
}
  async listInsurerDiscounts(
    page = 1,
    limit = 10,
    filters: Record<string, any> = {},
    sortBy = "name",
    sortOrder: "asc" | "desc" = "desc",
    searchTerm?: string,
    dropdown = false
  ) {
    try {
      const validatedPage = Math.max(1, Number(page) || 1);
      const validatedLimit = Math.max(1, Number(limit) || 10);

      const { where, orderBy, take, skip, select } = buildQueryOptions({
        entityName: "insurerdiscount",
        filters,
        sortBy,
        sortOrder,
        searchTerm,
        page: validatedPage,
        limit: dropdown ? 50 : validatedLimit,
        dropdown,
      });

      const finalWhere = {
        ...where,
        isDeleted: false,
      };

      if (dropdown) {
        const queryOptions: any = {
          where: finalWhere,
          orderBy,
          skip,
          take,
        };

        if (select) {
          queryOptions.select = {
            ...select,
            mappings: {
              where: { isDeleted: false },
              take: 1,
              select: {
                gProductId: true,
                gPolicyTypeId: true,
              },
            },
          };
        } else {
          queryOptions.select = {
            id: true,
            name: true,
            gInsurerId: true,
            gDiscountId: true,
            mappings: {
              where: { isDeleted: false },
              take: 1,
              select: {
                gProductId: true,
                gPolicyTypeId: true,
              },
            },
          };
        }

        const items = await this.prisma.insurerDiscount.findMany(queryOptions);

        const processedItems = (
          await Promise.all(
            items.map(async (item: any) => {
              try {
                const mapping = item.mappings?.[0];

                const validations = await Promise.all([
                  this.grpcValidator.verify(
                    "masters",
                    "GetInsurer",
                    { id: item.gInsurerId },
                    "insurer master",
                    { returnData: true }
                  ).catch(() => null),

                  this.grpcValidator.verify(
                    "masters",
                    "GetGeneralDiscount",
                    { id: item.gDiscountId },
                    "general discount",
                    { returnData: true }
                  ).catch(() => null),

                  mapping?.gProductId
                    ? this.grpcValidator.verify(
                      "masters",
                      "GetGeneralKeyValueStore",
                      { id: mapping.gProductId },
                      "product",
                      { returnData: true }
                    ).catch(() => null)
                    : Promise.resolve(null),

                  mapping?.gPolicyTypeId
                    ? this.grpcValidator.verify(
                      "masters",
                      "GetGeneralKeyValueStore",
                      { id: mapping.gPolicyTypeId },
                      "policy type",
                      { returnData: true }
                    ).catch(() => null)
                    : Promise.resolve(null),
                ]);

                const [insurer, discount, product, policyType] = validations;

                if (!insurer || !discount) {
                  return null;
                }

                if (mapping?.gProductId && !product) {
                  return null;
                }

                if (mapping?.gPolicyTypeId && !policyType) {
                  return null;
                }

                return { id: item.id, name: item.name };
              } catch {
                return null;
              }
            })
          )
        ).filter(Boolean);

        return {
          items: processedItems,
          total: processedItems.length,
          currentPage: 0,
          totalPages: 0,
        };
      }


      const queryOptions = {
        where: finalWhere,
        orderBy,
        skip,
        take,
        include: {
          mappings: {
            where: { isDeleted: false },
            take: 1,
          },
        },
      };

      const [items, totalCount] = await this.prisma.$transaction([
        this.prisma.insurerDiscount.findMany(queryOptions),
        this.prisma.insurerDiscount.count({ where: finalWhere }),
      ]);

      // Enrich and filter the fetched page
      const processedItems = (
        await Promise.all(
          items.map(async (item: any) => {
            try {
              const enriched = await this.enrichWithNames(item);

              if (!enriched?.gInsurerName || !enriched?.gDiscountName) {
                return null;
              }

              if (enriched.gProductId && !enriched.gProductName) {
                return null;
              }

              if (enriched.gPolicyTypeId && !enriched.gPolicyTypeName) {
                return null;
              }

              return enriched;
            } catch {
              return null;
            }
          })
        )
      ).filter(Boolean);

      const total = processedItems.length;
      return {
        items: processedItems,
        total,
        currentPage: validatedPage,
        totalPages: Math.ceil(totalCount / validatedLimit),
      };
    } catch (error) {
      this.logger.error(
        {
          action: "LIST_INSURER_DISCOUNTS_ERROR",
          error: error.message,
          stack: error.stack,
          filters,
          page,
          limit,
        },
        "Error occurred while listing insurer discount"
      );

      throw error;
    }
  }

  async updateInsurerDiscount(
    id: string,
    dto: UpdateInsurerDiscountDto,
    meta?: any
  ) {
    const existing = await this.repo.findFirst<any>(
      "insurerDiscount",
      {
        id,
        isDeleted: false,
      },
      undefined,
      {
        mappings: {
          where: { isDeleted: false },
          take: 1,
        },
      }
    );


    if (!existing) {
      throw ResponseFactory.notFound(`Discount with ID ${id} not found`);
    }

    if (dto.gInsurerId) {
      await this.grpcValidator.verify(
        "masters",
        "GetInsurer",
        { id: dto.gInsurerId },
        "insurer master",
        { returnData: true }
      );
    }

    if (dto.gDiscountId) {
      await this.grpcValidator.verify(
        "masters",
        "GetGeneralDiscount",
        { id: dto.gDiscountId },
        "general discount",
        { returnData: true }
      );
    }

    if (dto.gProductId) {
      await this.grpcValidator.verify(
        "masters",
        "GetGeneralKeyValueStore",
        { id: dto.gProductId },
        "product",
        { returnData: true }
      );
    }

    if (dto.gPolicyTypeId) {
      await this.grpcValidator.verify(
        "masters",
        "GetGeneralKeyValueStore",
        { id: dto.gPolicyTypeId },
        "policy type",
        { returnData: true }
      );
    }

    if (
      dto.name &&
      dto.name.trim().toLowerCase() !== existing.name.trim().toLowerCase()
    ) {
      const duplicate = await this.repo.findFirst<any>(
        "insurerDiscount",
        {
          name: {
            equals: dto.name,
            mode: "insensitive",
          },
          isDeleted: false,
          id: { not: id },
        }
      );

      if (duplicate) {
        throw ResponseFactory.conflict(
          `Discount name "${dto.name}" already exists`
        );
      }
    }

    try {
      this.logger.info({
        action: "UPDATE_DISCOUNT_START",
        discountId: id,
        fieldsToUpdate: Object.keys(dto),
      });

      const result = await this.prisma.$transaction(async (tx) => {
        const updated = await tx.insurerDiscount.update({
          where: { id },
          data: {
            name: dto.name ?? existing.name,
            code: dto.code ?? existing.code,
            gInsurerId: dto.gInsurerId ?? existing.gInsurerId,
            gDiscountId: dto.gDiscountId ?? existing.gDiscountId,
            isActive: dto.isActive ?? existing.isActive,
            updatedBy: dto.updatedBy,
            updatedAt: new Date(),
          },
        });

        let updatedMapping: any = null;

        if (dto.gProductId || dto.gPolicyTypeId) {
          const existingMap = await tx.insurerDiscountMap.findFirst({
            where: {
              iDiscountId: id,
              isDeleted: false,
            },
          });

          if (existingMap) {
            updatedMapping = await tx.insurerDiscountMap.update({
              where: { id: existingMap.id },
              data: {
                gProductId: dto.gProductId ?? existingMap.gProductId,
                gPolicyTypeId: dto.gPolicyTypeId ?? existingMap.gPolicyTypeId,
                updatedBy: dto.updatedBy,
                updatedAt: new Date(),
              },
            });
          } else if (dto.gProductId && dto.gPolicyTypeId) {
            updatedMapping = await tx.insurerDiscountMap.create({
              data: {
                gProductId: dto.gProductId,
                gPolicyTypeId: dto.gPolicyTypeId,
                iDiscountId: id,
                isActive: true,
                createdBy: dto.updatedBy,
              },
            });
          }
        }

        this.logger.info({
          action: "UPDATE_DISCOUNT_SUCCESS",
          discountId: id,
          updatedFields: Object.keys(dto),
        });

        await this.auditHelper
          .log({
            entityTypeId: 'insurerDiscount',
            entityId: id,
            actionDesc: "UPDATE",
            sourceService: "motor-insurance-svc",
            severity: "INFO",
            fullBeforeData: existing,
            fullAfterData: { ...updated, mapping: updatedMapping },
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

        return {
          ...updated,
          mappings: updatedMapping ? [updatedMapping] : existing.mappings,
        };
      });

      return this.enrichWithNames(result);
    } catch (error: any) {
      this.logger.error(
        {
          action: "UPDATE_DISCOUNT_ERROR",
          id,
          error: error.message,
          stack: error.stack,
        },
        "Error occurred while updating discount"
      );

      await this.auditHelper
        .log({
          entityTypeId: 'insurerDiscount',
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
        .catch((err) =>
          this.logger.error({ action: "AUDIT_LOG_FAILED", error: err.message })
        );

      if (error.code === "P2002") {
        throw ResponseFactory.badRequest(
          "Duplicate discount mapping already exists for the given product and policy type"
        );
      }
      ResponseFactory.internalError(
        error.message || "Failed to update insurer discount"
      );
    }
  }

  async deleteInsurerDiscount(
    ids: string[] | string,
    deletedBy?: string,
    meta?: any
  ) {
    try {
      const idArray = Array.isArray(ids) ? ids : [ids];

      const existing: any = await this.repo.findAll("insurerDiscount", {
        where: { id: { in: idArray }, isDeleted: false },
      });

      const foundIds = existing.map((e) => e.id);
      const notFoundIds = idArray.filter((id) => !foundIds.includes(id));

      if (notFoundIds.length > 0) {
        throw ResponseFactory.notFound(
          `Discounts not found: ${notFoundIds.join(", ")}`
        );
      }

      await this.prisma.$transaction(async (tx) => {
        await tx.insurerDiscount.updateMany({
          where: { id: { in: foundIds } },
          data: {
            isDeleted: true,
            deletedAt: new Date(),
            deletedBy,
          },
        });

        await tx.insurerDiscountMap.updateMany({
          where: {
            iDiscountId: { in: foundIds },
            isDeleted: false,
          },
          data: {
            isDeleted: true,
            deletedAt: new Date(),
            deletedBy,
          },
        });
      });

      this.logger.info(
        {
          action: "DELETE_DISCOUNT_SUCCESS",
          deletedCount: foundIds.length,
          ids: foundIds,
        },
        "Discount(s) deleted successfully"
      );

      await this.auditHelper
        .log({
          entityTypeId: 'insurerDiscount',
          entityId: foundIds.join(","),
          actionDesc: "DELETE",
          sourceService: "motor-insurance-svc",
          severity: "INFO",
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

      return { message: "Deleted successfully", deletedCount: foundIds.length };
    } catch (error) {
      this.logger.error(
        {
          action: "DELETE_COVERAGE_ERROR",
          error: error.message,
          stack: error.stack,
        },
        "Error occurred while deleting coverages"
      );

      await this.auditHelper
        .log({
          entityTypeId: 'insurerDiscount',
          entityId: Array.isArray(ids) ? ids.join(",") : ids,
          actionDesc: "DELETE",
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
        .catch((err) =>
          this.logger.error({ action: "AUDIT_LOG_FAILED", error: err.message })
        );

      throw error;
    }
  }

  private async enrichWithNames(discount: any) {
    try {
      const mapping = discount.mappings?.[0];
      // Log for debugging
      if (!mapping) {
        this.logger.warn({
          action: "ENRICH_NO_MAPPING",
          discountId: discount.id,
          message: "No mapping found for discount",
        });
      }

      const promises = [
        this.grpcValidator
          .verify(
            "masters",
            "GetInsurer",
            { id: discount.gInsurerId },
            "insurer master",
            { returnData: true }
          )
          .catch(() => null),
        this.grpcValidator
          .verify(
            "masters",
            "GetGeneralDiscount",
            { id: discount.gDiscountId },
            "general discount",
            { returnData: true }
          )
          .catch(() => null),
      ];

      // Add product and policy type validation if mapping exists
      if (mapping?.gProductId) {
        promises.push(
          this.grpcValidator
            .verify(
              "masters",
              "GetGeneralKeyValueStore",
              { id: mapping.gProductId },
              "product",
              { returnData: true }
            )
            .catch(() => null)
        );
      } else {
        promises.push(Promise.resolve(null));
      }

      if (mapping?.gPolicyTypeId) {
        promises.push(
          this.grpcValidator
            .verify(
              "masters",
              "GetGeneralKeyValueStore",
              { id: mapping.gPolicyTypeId },
              "policy type",
              { returnData: true }
            )
            .catch(() => null)
        );
      } else {
        promises.push(Promise.resolve(null));
      }

      const [insurer, generalDiscount, product, policyType] =
        await Promise.all(promises);

      // Remove the relation data from response
      const { mappings, ...discountData } = discount;
      console.log(discountData,"discountData")
      return {
        ...discountData,
        gInsurerName: insurer?.companyName || null,
        gDiscountName: generalDiscount?.name || generalDiscount?.discount?.name,
        gProductId: mapping?.gProductId || null,
        gProductName: product?.keyName || null,
        gPolicyTypeId: mapping?.gPolicyTypeId || null,
        gPolicyTypeName: policyType?.keyName || null,
      };
    } catch (error) {
      this.logger.error({
        action: "ENRICH_ERROR",
        discountId: discount?.id,
        error: error.message,
      });

      const { mappings, ...discountData } = discount;
      return {
        ...discountData,
        gInsurerName: null,
        gDiscountName: null,
        gProductId: null,
        gProductName: null,
        gPolicyTypeId: null,
        gPolicyTypeName: null,
      };
    }
  }


}
