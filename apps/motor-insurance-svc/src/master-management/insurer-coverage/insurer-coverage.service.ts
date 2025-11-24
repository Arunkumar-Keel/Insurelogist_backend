import { Inject, Injectable } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { RpcException } from "@nestjs/microservices";
import { status } from "@grpc/grpc-js/build/src";
import {
  CreateInsurerCoverageDto,
  UpdateInsurerCoverageDto,
} from "./dto/insurer-coverage.dto";
import { DynamicGrpcValidationService } from "../../../../../libs/grpc/dynamic-grpc-validation.service";
import { AuditPublisher } from "@app/shared/audit-log/audit-publisher";
import type { Logger } from "pino";
import { ResponseFactory } from "@app/shared";
import { RepositoryService } from "@app/shared/repositories/prisma.respository";

@Injectable()
export class InsurerCoverageService {
  private readonly repo: RepositoryService;

  constructor(
    private readonly prisma: PrismaService,
    private readonly grpcValidator: DynamicGrpcValidationService,
    private readonly auditHelper: AuditPublisher,
    @Inject("LOGGER") private readonly logger: Logger
  ) {}

  async createInsurerCoverage(
    payload: { meta?: any } & CreateInsurerCoverageDto
  ) {
    const { meta, ...dto } = payload;
    console.log("dtoooo", dto);

    try {
      const existing = await this.repo.findFirst("insurerCoverage", {
        where: {
          isDeleted: false,
          name: dto.name,
          gInsurerId: dto.gInsurerId,
          gCoverageId: dto.gCoverageId,
        },
      });

      if (existing) {
        this.logger.warn(
          { action: "CREATE_COVERAGE_ALREADY_EXISTS", coverageName: dto.name },
          `Coverage with name "${dto.name}" already exists`
        );
       ResponseFactory.conflict(
         `Coverage "${dto.name}" already exists for this insurer.`,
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
            entityId: create.id,
            actionDesc: "CREATE",
            sourceService: "insurer-service",
            severity: "INFO",
            fullAfterData: create,
            metadata: { mappingId: create.id },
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
          actionDesc: "CREATE",
          sourceService: "insurer-service",
          severity: "ERROR",
          metadata: { error: error.message },
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
        })
        .catch((err) =>
          this.logger.error({ action: "AUDIT_LOG_FAILED", error: err.message })
        );

      if (error.code === "P2002") {
        ResponseFactory.conflict(          
            "This coverage mapping already exists for the given product and policy type.",
        );
      }

      ResponseFactory.internalError(
      `${error.message} || "Failed to create insurer coverage`
      );
    }
  }

  async getInsurerCoverage(id: string, meta?: any) {
    try {
      const coverage: any = await this.repo.findUnique("insurerCoverage", {
        where: { id },
      });

      if (!coverage || coverage.isDeleted) {
       ResponseFactory.notFound(
        `Coverage with ID ${id} not found`,
        );
      }
      this.logger.info(
        { action: "GET_COVERAGE_SUCCESS", coverageId: id },
        "Coverage fetched successfully"
      );

      await this.auditHelper
        .log({
          entityId: id,
          actionDesc: "VIEW",
          sourceService: "insurer-service",
          severity: "INFO",
          fullAfterData: coverage,
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
        })
        .catch((err) =>
          this.logger.error({ action: "AUDIT_LOG_FAILED", error: err.message })
        );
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

      await this.auditHelper
        .log({
          actionDesc: "VIEW",
          sourceService: "insurer-service",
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
    const skip = (page - 1) * limit;

    const where: Record<string, any> = { isDeleted: false };

    if (filters.gInsurerId) where.gInsurerId = filters.gInsurerId;
    if (filters.gCoverageTypeId)
      where.gCoverageTypeId = filters.gCoverageTypeId;
    if (filters.isActive !== undefined) where.isActive = filters.isActive;
    if (filters.deleted !== undefined) where.isDeleted = filters.deleted;
    if (filters.createdBy) where.createdBy = filters.createdBy;
    if (filters.updatedBy) where.updatedBy = filters.updatedBy;

    if (searchTerm && searchTerm.trim()) {
      where.OR = [
        { name: { contains: searchTerm, mode: "insensitive" } },
        { description: { contains: searchTerm, mode: "insensitive" } },
      ];
    }

    if (dropdown) {
      const items = await this.repo.findAll("insurerCoverage", {
        where,
        orderBy: { [sortBy]: sortOrder },
        select: { id: true, name: true },
      });

      return {
        items,
        total: items.length,
        currentPage: 0,
        totalPages: 0,
      };
    }

    const [items, total] = await Promise.all([
      this.repo.findAll("insurerCoverage", {
        where,
        skip,
        take: limit,
        orderBy: { [sortBy]: sortOrder },
      }),
      this.repo.count("insurerCoverage", { where }),
    ]);

    const enrichedItems = await Promise.all(
      items.map((item) => this.enrichWithNames(item))
    );

    return {
      items: enrichedItems,
      total,
      currentPage: page,
      totalPages: Math.ceil(total / limit),
    };
  }

  async updateInsurerCoverage(
    id: string,
    dto: UpdateInsurerCoverageDto,
    meta?: any
  ) {
    const existing : any = await this.repo.findUnique('insurerCoverage',{
      where: { id },
    });

    if (!existing || existing.isDeleted) {
      ResponseFactory.notFound(
        `Coverage with ID ${id} not found`,
      );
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
        ResponseFactory.conflict(  `Coverage with name "${dto.name}" already exists`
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
            entityId: id,
            actionDesc: "UPDATE",
            sourceService: "insurer-service",
            severity: "INFO",
            fullBeforeData: existing,
            fullAfterData: updated,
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
          actionDesc: "UPDATE",
          sourceService: "insurer-service",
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

      if (error.code === "P2002") {
        ResponseFactory.conflict(
            "This coverage mapping already exists for the given product and policy type.",
        );
      }

      throw new RpcException({
        code: status.INTERNAL,
        message: error.message || "Failed to update insurer coverage",
      });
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
        ResponseFactory.notFound(
           `Coverage IDs not found or already deleted: ${notFound.join(", ")}`,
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
          actionDesc: "DELETE",
          sourceService: "insurer-service",
          severity: "INFO",
          metadata: { deletedIds: foundIds },
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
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
          actionDesc: "DELETE",
          sourceService: "insurer-service",
          severity: "ERROR",
          metadata: { error: error.message },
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

  private async enrichWithNames(coverage: any) {
    console.log("coverage", coverage);

    try {
      // First, fetch the mapping to get gProductId and gPolicyTypeId
      const mapping: any = await this.repo.findAll("insurerCoverageMap", {
        where: {
          iCoverageId: coverage.id,
          isDeleted: false,
        },
      });

      console.log("mapping found:", mapping);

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
          // Use mapping.gProductId instead of coverage.gProductId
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
          // Use mapping.gPolicyTypeId instead of coverage.gPolicyTypeId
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

      console.log(
        "coverageType:",
        coverageType,
        "product:",
        product,
        "policyType:",
        policyType,
        "generalCoverage",
        generalCoverage
      );

      return {
        ...coverage,
        gInsurerName: insurer?.companyName || null,
        gCoverageName: generalCoverage?.coverage?.name || null,
        gCoverageTypeName: coverageType?.keyName || null,
        gProductName: product?.keyName || null,
        gPolicyTypeName: policyType?.keyName || null,
        // Optionally include the IDs as well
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
