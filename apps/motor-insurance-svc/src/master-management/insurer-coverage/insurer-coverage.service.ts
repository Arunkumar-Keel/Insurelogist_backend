import { Inject, Injectable } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import {
  CreateInsurerCoverageDto,
  UpdateInsurerCoverageDto,
} from "./dto/insurer-coverage.dto";
import { AuditPublisher } from "@app/shared/audit-log/audit-publisher";
import type { Logger } from "pino";
import { ResponseFactory } from "@app/shared";
import { RepositoryService } from "@app/shared/repositories/prisma.respository";
import { DynamicGrpcValidationService } from "@app/shared/grpc/validation/dynamic-grpc-validation.service";

@Injectable()
export class InsurerCoverageService {

  constructor(
    private readonly prisma: PrismaService,
    private readonly grpcValidator: DynamicGrpcValidationService,
    private readonly auditHelper: AuditPublisher,
    private readonly repo: RepositoryService,

    @Inject("LOGGER") private readonly logger: Logger
  ) {}

  async createInsurerCoverage(
    payload: { meta?: any } & CreateInsurerCoverageDto
  ) {
    const { meta, ...dto } = payload;

    try {
      const existing = await this.repo.findFirst("insurerCoverage", {
        isDeleted: false,
        name: dto.name,
        gInsurerId: dto.gInsurerId,
        gCoverageId: dto.gCoverageId,
      });

      if (existing) {
        this.logger.warn(
          { action: "CREATE_COVERAGE_ALREADY_EXISTS", coverageName: dto.name },
          `Coverage with name "${dto.name}" already exists`
        );
        return ResponseFactory.conflict(
          `Coverage "${dto.name}" already exists for this insurer.`
        );
      }

      const insurer = await this.grpcValidator.verify(
        "masters",
        "GetInsurer",
        { id: dto.gInsurerId },
        "insurer master",
        { returnData: true }
      );

      const coverage = await this.grpcValidator.verify(
        "masters",
        "GetGeneralCoverage",
        { id: dto.gCoverageId },
        "general coverage",
        { returnData: true }
      );

      if (dto.gCoverageTypeId) {
        await this.grpcValidator.verify(
          "masters",
          "GetGeneralKeyValueStore",
          { id: dto.gCoverageTypeId },
          "coverage type",
          { returnData: true }
        );
      }

      await this.grpcValidator.verify(
        "masters",
        "GetGeneralKeyValueStore",
        { id: dto.gProductId },
        "product",
        { returnData: true }
      );

      await this.grpcValidator.verify(
        "masters",
        "GetGeneralKeyValueStore",
        { id: dto.gPolicyTypeId },
        "policy type",
        { returnData: true }
      );

      const result = await this.prisma.$transaction(async (tx) => {
        const create = await tx.insurerCoverage.create({
          data: {
            gInsurerId: dto.gInsurerId,
            gCoverageId: dto.gCoverageId,
            gCoverageTypeId: dto.gCoverageTypeId,
            name: dto.name,
            code: dto.code,
            isActive: dto.isActive ?? true,
          },
        });

        await tx.insurerCoverageMap.create({
          data: {
            gProductId: dto.gProductId,
            gPolicyTypeId: dto.gPolicyTypeId,
            iCoverageId: create.id,
            isActive: true,
          },
        });
        this.logger.info(
          { action: "CREATE_COVERAGE_SUCCESS", coverageId: create.id },
          "Coverage created successfully"
        );
        await this.auditHelper
          .log({
            entityTypeId: 'insurerCoverage',
            entityId: create.id,
            actionDesc: "CREATE",
            sourceService: "motor-insurance-svc",
            severity: "INFO",
            deltaData: create,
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

        return create;
      });

      return {
        ...result,
        gInsurerName: insurer.companyName || null,
        gCoverageName: coverage.name || null,
      };
    } catch (error: any) {
      this.logger.error(
        {
          action: "CREATE_COVERAGE_ERROR",
          coverageName: dto.name,
          error: error.message,
        },
        "Error occurred while creating coverage"
      );

      await this.auditHelper
        .log({
          entityTypeId: 'insurerCoverage',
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
      throw error
    }
  }

  async getInsurerCoverage(id: string, meta?: any) {
    try {
      const coverage: any = await this.repo.findActiveById("insurerCoverage",
        id,
        undefined,
        {
          mappings: {
            where: { isDeleted: false },
            take: 1,
          },
        }
      );
      if (!coverage || coverage.isDeleted) {
        return ResponseFactory.notFound(`Coverage with ID ${id} not found`);
      }
      this.logger.info(
        { action: "GET_COVERAGE_SUCCESS", coverageId: id },
        "Coverage fetched successfully"
      );
      const enriched = await this.enrichWithNames(coverage);

      if (!enriched.gInsurerName) {
        return ResponseFactory.notFound(`Coverage with ID ${id} not found`);
      }

      if (!enriched.gCoverageName) {
        return ResponseFactory.notFound(`Coverage with ID ${id} not found`);
      }

      if (enriched.gProductId && !enriched.gProductName) {
        return ResponseFactory.notFound(`Coverage with ID ${id} not found`);
      }

      if (enriched.gPolicyTypeId && !enriched.gPolicyTypeName) {
        return ResponseFactory.notFound(`Coverage with ID ${id} not found`);
      }
      if (meta?.authorization) {
        await this.auditHelper.log({
          entityTypeId: 'insurerCoverage',
          entityId: id,
          actionDesc: "VIEW",
          sourceService: "motor-insurance-svc",
          severity: "INFO",
          deltaData: coverage,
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
      return this.enrichWithNames(coverage);
    } catch (error) {
      this.logger.error(
        {
          action: "GET_COVERAGE_ERROR",
          coverageId: id,
          error: error.message,
          stack: error.stack,
        },
        "Error occurred while fetching coverage"
      );
      if (meta?.authorization) {
        await this.auditHelper.log({
          entityTypeId: 'insurerCoverage',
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
      throw error
    }
  }
 async getInsurerCoverages(gCoverageId: string, gInsurerId?: string, meta?: any) {
  try {
    const where: any = {
      gCoverageId,
      isDeleted: false,
    };

    if (gInsurerId) {
      where.gInsurerId = gInsurerId;
    }

    const coverage: any = await this.repo.findFirst("insurerCoverage", where);

    if (!coverage) {
      return ResponseFactory.notFound(
        `Coverage not found for given criteria`
      );
    }

    this.logger.info(
      { action: "GET_COVERAGE_SUCCESS", coverageId: coverage.id },
      "Coverage fetched successfully"
    );

    const enriched = await this.enrichWithNames(coverage);

    return enriched;
  } catch (error: any) {
    this.logger.error(
      {
        action: "GET_COVERAGE_ERROR",
        error: error.message,
        stack: error.stack,
      },
      "Error occurred while fetching coverage"
    );
    throw error;
  }
}
  async listInsurerCoverage(
    page = 1,
    limit = 10,
    filters: Record<string, any> = {},
    sortBy = "name",
    sortOrder: "asc" | "desc" = "asc",
    searchTerm?: string,
    dropdown = false
  ) {
    try {
      const validatedPage = Math.max(1, Number(page) || 1);
      const validatedLimit = Math.max(1, Number(limit) || 10);
      const skip = (validatedPage - 1) * validatedLimit;

      const where: Record<string, any> = { isDeleted: false };

      if (filters.gInsurerId) where.gInsurerId = filters.gInsurerId;
      if (filters.gCoverageTypeId) where.gCoverageTypeId = filters.gCoverageTypeId;
      if (filters.isActive !== undefined) where.isActive = filters.isActive;
      if (filters.deleted !== undefined) where.isDeleted = filters.deleted;
      if (filters.createdBy) where.createdBy = filters.createdBy;
      if (filters.updatedBy) where.updatedBy = filters.updatedBy;

            if (filters.gProductId || filters.gPolicyTypeId) {
        where.mappings = {
          some: {
            isDeleted: false,
            ...(filters.gProductId && { gProductId: filters.gProductId }),
            ...(filters.gPolicyTypeId && { gPolicyTypeId: filters.gPolicyTypeId }),
          },
        };
      }

      if (searchTerm && searchTerm.trim()) {
        where.OR = [
          { name: { contains: searchTerm, mode: "insensitive" } },
          { code: { contains: searchTerm, mode: "insensitive" } },
        ];
      }

      const allItems = await this.repo.findAll<any>("insurerCoverage", {
        where,
        orderBy: { [sortBy]: sortOrder },
      });


      const processedItems = (
        await Promise.all(
          allItems.map(async (item: any) => {
            try {
              if (dropdown) {
                const [insurer, coverage] = await Promise.all([
                  this.grpcValidator.verify(
                    "masters",
                    "GetInsurer",
                    { id: item.gInsurerId },
                    "insurer master",
                    { returnData: true }
                  ).catch(() => null),
                  this.grpcValidator.verify(
                    "masters",
                    "GetGeneralCoverage",
                    { id: item.gCoverageId },
                    "general coverage",
                    { returnData: true }
                  ).catch(() => null),
                ]);

                if (!insurer || !coverage) {
                  return null;
                }
                return { id: item.id, name: item.name };
              } else {
                const enriched = await this.enrichWithNames(item);

                if (!enriched?.gInsurerName || !enriched?.gCoverageName) {
                  return null;
                }

                return enriched;
              }
            } catch (error: any) {
              return null;
            }
          })
        )
      ).filter(Boolean);

      if (!dropdown) {
        const total = processedItems.length;
        const startIndex = skip;
        const endIndex = skip + validatedLimit;
        const paginatedItems = processedItems.slice(startIndex, endIndex);
        return {
          items: paginatedItems,
          total,
          currentPage: validatedPage,
          totalPages: Math.ceil(total / validatedLimit),
        };
      }

      return {
        items: processedItems,
        total: processedItems.length,
        currentPage: 0,
        totalPages: 0,
      };
    } catch (error) {
      this.logger.error(
        {
          action: "LIST_COVERAGE_ERROR",
          error: error.message,
          stack: error.stack,
          filters,
          page,
          limit,
        },
        "Error occurred while listing insurer coverage"
      );

      throw error;
    }
  }

  async updateInsurerCoverage(
    id: string,
    dto: UpdateInsurerCoverageDto,
    meta?: any
  ) {
    const existing: any = await this.repo.findUnique("insurerCoverage", {
      where: { id },
    });

    if (!existing || existing.isDeleted) {
      throw ResponseFactory.notFound(`Coverage with ID ${id} not found`);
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

    if (dto.gCoverageId) {
      await this.grpcValidator.verify(
        "masters",
        "GetGeneralCoverage",
        { id: dto.gCoverageId },
        "general coverage",
        { returnData: true }
      );
    }

    if (dto.gCoverageTypeId) {
      await this.grpcValidator.verify(
        "masters",
        "GetCoverageType",
        { id: dto.gCoverageTypeId },
        "coverage type",
        { returnData: true }
      );
    }

    if (dto.gProductId) {
      await this.grpcValidator.verify(
        "masters",
        "GetProduct",
        { id: dto.gProductId },
        "product",
        { returnData: true }
      );
    }

    if (dto.gPolicyTypeId) {
      await this.grpcValidator.verify(
        "masters",
        "GetPolicyType",
        { id: dto.gPolicyTypeId },
        "policy type",
        { returnData: true }
      );
    }

    if (dto.name && dto.name !== existing.name) {
      const duplicate = await this.repo.findFirst("insurerCoverage", {
        where: {
          name: dto.name,
          isDeleted: false,
          NOT: { id },
        },
      });

      if (duplicate) {
        throw ResponseFactory.conflict(
          `Coverage with name "${dto.name}" already exists`
        );
      }
    }

    try {
      const result = await this.prisma.$transaction(async (tx) => {
        const updated = await tx.insurerCoverage.update({
          where: { id },
          data: {
            gInsurerId: dto.gInsurerId ?? existing.gInsurerId,
            gCoverageId: dto.gCoverageId ?? existing.gCoverageId,
            gCoverageTypeId: dto.gCoverageTypeId ?? existing.gCoverageTypeId,
            name: dto.name ?? existing.name,
            code: dto.code ?? existing.code,
            isActive: dto.isActive ?? existing.isActive,
            updatedAt: new Date(),
          },
        });

        if (dto.gProductId || dto.gPolicyTypeId) {
          const existingMap = await tx.insurerCoverageMap.findFirst({
            where: {
              iCoverageId: id,
              isDeleted: false,
            },
          });

          if (existingMap) {
            await tx.insurerCoverageMap.update({
              where: { id: existingMap.id },
              data: {
                gProductId: dto.gProductId ?? existingMap.gProductId,
                gPolicyTypeId: dto.gPolicyTypeId ?? existingMap.gPolicyTypeId,
                updatedAt: new Date(),
              },
            });
          } else if (dto.gProductId && dto.gPolicyTypeId) {
            await tx.insurerCoverageMap.create({
              data: {
                gProductId: dto.gProductId,
                gPolicyTypeId: dto.gPolicyTypeId,
                iCoverageId: id,
                isActive: true,
              },
            });
          }
        }
        this.logger.info(
          { action: "UPDATE_COVERAGE_SUCCESS", coverageId: id },
          "Coverage updated successfully"
        );
        await this.auditHelper
          .log({
            entityTypeId: 'insurerCoverage',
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
          .catch((err) =>
            this.logger.error({
              action: "AUDIT_LOG_FAILED",
              error: err.message,
            })
          );

        return updated;
      });

      return this.enrichWithNames(result);
    } catch (error: any) {
      this.logger.error(
        {
          action: "UPDATE_COVERAGE_ERROR",
          coverageId: id,
          error: error.message,
          stack: error.stack,
        },
        "Error occurred while updating coverage"
      );

      await this.auditHelper
        .log({
          entityTypeId: 'insurerCoverage',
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
        throw ResponseFactory.conflict(
          "This coverage mapping already exists for the given product and policy type."
        );
      }

      ResponseFactory.internalError(
        error.message || "Failed to update insurer coverage"
      );
    }
  }

  async deleteInsurerCoverage(ids: string[] | string, meta?: any) {
    try {
      const idArray = Array.isArray(ids) ? ids : [ids];

      const existing: any = await this.repo.findAll("insurerCoverage", {
        where: { id: { in: idArray }, isDeleted: false },
      });

      const foundIds = existing.map((e) => e.id);
      const notFound = idArray.filter((id) => !foundIds.includes(id));

      if (notFound.length > 0) {
        throw ResponseFactory.notFound(
          `Coverage IDs not found or already deleted: ${notFound.join(", ")}`
        );
      }

      await this.prisma.$transaction(async (tx) => {
        await tx.insurerCoverage.updateMany({
          where: { id: { in: foundIds } },
          data: {
            isDeleted: true,
            deletedAt: new Date(),
          },
        });

        await tx.insurerCoverageMap.updateMany({
          where: {
            iCoverageId: { in: foundIds },
            isDeleted: false,
          },
          data: {
            isDeleted: true,
            deletedAt: new Date(),
          },
        });
      });

      this.logger.info(
        { action: "DELETE_COVERAGE_SUCCESS", deletedIds: foundIds },
        "Coverages and their product mappings deleted successfully"
      );

      await this.auditHelper
        .log({
          entityTypeId: 'insurerCoverage',
          entityId: foundIds.join(','),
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
      return ResponseFactory.success(
        { deletedCoverages: foundIds.length },
        "Coverages and their product mappings deleted successfully."
      );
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
          entityTypeId: 'insurerCoverage',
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

  private async enrichWithNames(coverage: any) {
    try {
      const mapping: any = await this.repo.findFirst("insurerCoverageMap", {
          iCoverageId: coverage.id,
          isDeleted: false,
      });

      const [insurer, generalCoverage, coverageType, product, policyType] =
        await Promise.all([
          this.grpcValidator
            .verify(
              "masters",
              "GetInsurer",
              { id: coverage.gInsurerId },
              "insurer master",
              { returnData: true }
            )
            .catch(() => null),
          this.grpcValidator
            .verify(
              "masters",
              "GetGeneralCoverage",
              { id: coverage.gCoverageId },
              "general coverage",
              { returnData: true }
            )
            .catch(() => null),
          coverage.gCoverageTypeId
            ? this.grpcValidator
              .verify(
                "masters",
                "GetGeneralKeyValueStore",
                { id: coverage.gCoverageTypeId },
                "coverage type",
                { returnData: true }
              )
              .catch(() => null)
            : null,
          mapping?.gProductId
            ? this.grpcValidator
              .verify(
                "masters",
                "GetGeneralKeyValueStore",
                { id: mapping.gProductId },
                "product",
                { returnData: true }
              )
              .catch(() => null)
            : null,
          mapping?.gPolicyTypeId
            ? this.grpcValidator
              .verify(
                "masters",
                "GetGeneralKeyValueStore",
                { id: mapping.gPolicyTypeId },
                "policy type",
                { returnData: true }
              )
              .catch(() => null)
            : null,
        ]);

      return {
        ...coverage,
        gInsurerName: insurer?.companyName || null,
        gCoverageName: generalCoverage?.coverage?.name || null,
        gCoverageTypeName: coverageType?.keyName || null,
        gProductName: product?.keyName || null,
        gPolicyTypeName: policyType?.keyName || null,
        gProductId: mapping?.gProductId || null,
        gPolicyTypeId: mapping?.gPolicyTypeId || null,
      };
    } catch (error) {
      console.error("Error enriching coverage:", error);
      return {
        ...coverage,
        gInsurerName: null,
        gCoverageName: null,
        gCoverageTypeName: null,
        gProductName: null,
        gPolicyTypeName: null,
        gProductId: null,
        gPolicyTypeId: null,
      };
    }
  }



}
