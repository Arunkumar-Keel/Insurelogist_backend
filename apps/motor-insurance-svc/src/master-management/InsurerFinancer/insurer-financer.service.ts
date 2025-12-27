import { Inject, Injectable } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import {
  CreateInsurerFinancerDto,
  UpdateInsurerFinancerDto,
} from "../model/dtos/insurer-financer.dto";
import { AuditPublisher } from "@app/shared/audit-log/audit-publisher";
import type { Logger } from "pino";
import { RepositoryService } from "@app/shared/repositories/prisma.respository";
import { ResponseFactory } from "@app/shared";
import { DynamicGrpcValidationService } from "@app/shared/grpc/validation/dynamic-grpc-validation.service";
@Injectable()
export class InsurerFinancerService {
  private readonly repo: RepositoryService;
  constructor(
    private readonly prisma: PrismaService,
    private readonly grpcValidator: DynamicGrpcValidationService,
    private readonly auditHelper: AuditPublisher,
    @Inject("LOGGER") private readonly logger: Logger
  ) {
    this.repo = new RepositoryService(prisma);
  }

  private async enrichFinancerData(financer: any) {
    const [insurer, generalFinancer] = await Promise.all([
      this.grpcValidator
        .verify(
          "masters",
          "GetInsurer",
          { id: financer.gInsurerId },
          "insurer master",
          { returnData: true }
        )
        .catch(() => null),
      this.grpcValidator
        .verify(
          "masters",
          "GetGeneralFinancerListMaster",
          { id: financer.gFinancerId },
          "general financer",
          { returnData: true }
        )
        .catch(() => null),
    ]);

    return {
      ...financer,
      gInsurerName: insurer?.companyName || null,
      gFinancerName: generalFinancer?.financer?.name || null,
    };
  }

  async createFinancer(payload: { meta?: any } & CreateInsurerFinancerDto) {
    const { meta, ...dto } = payload;
    try {
      const insurer = await this.grpcValidator.verify(
        "masters",
        "GetInsurer",
        { id: dto.gInsurerId },
        "insurer master",
        { returnData: true }
      );

      const isGeneralFinancerExists = await this.grpcValidator.verify(
        "masters",
        "GetGeneralFinancerListMaster",
        { id: dto.gFinancerId },
        "general financer",
        { returnData: true }
      );

      const create: any = await this.repo.create("insurerFinancer", {
        gInsurerId: dto.gInsurerId,
        gFinancerId: dto.gFinancerId,
        code: dto.code,
        name: dto.name,
        isActive: dto.isActive ?? true,
        isDeleted: false,
        createdBy: dto.createdBy,
      });
      this.logger.info(
        { action: "CREATE_FINANCERLIST_SUCCESS", id: create.id },
        "New financer list entry created successfully"
      );
      await this.auditHelper
        .log({
          // entityTypeId: await this.entityTypeService.getEntityTypeId('generalFinancerList'),
          entityId: create.id,
          actionDesc: "CREATE",
          sourceService: "insurer-service",
          severity: "INFO",
          fullAfterData: create,
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
        })
        .catch((err) =>
          this.logger.error({ action: "AUDIT_LOG_FAILED", error: err.message })
        );
      return {
        ...create,
        gInsurerName: insurer.companyName || null,
        gFinancerName: isGeneralFinancerExists.name || null,
      };
    } catch (error) {
      this.logger.error(
        {
          action: "CREATE",
          name: dto.name,
          error: error.message,
          stack: error.stack,
        },
        "Error occurred while creating financer list entry"
      );
      await this.auditHelper
        .log({
          // entityTypeId: await this.entityTypeService.getEntityTypeId('generalFinancerList'),
          actionDesc: "CREATE",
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
      throw error;
    }
  }

  async getFinancer(id: string, meta?: any) {
    try {
      const financer = await this.repo.findUnique("insurerFinancer", {
        where: { id, isDeleted: false },
      });

      if (!financer) {
        throw ResponseFactory.notFound(`Financer with ID ${id} not found`);
      }

      return this.enrichFinancerData(financer);
    } catch (error) {
      this.logger.error(
        {
          action: "GET_GENERAL_FINANCER_ERROR",
          financerId: id,
          error: error.message,
          stack: error.stack,
        },
        "Error fetching financer details"
      );
      await this.auditHelper
        .log({
          // entityTypeId: await this.entityTypeService.getEntityTypeId('generalFinancerList'),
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
      throw error;
    }
  }

  async updateFinancer(
    dto: { id: string } & UpdateInsurerFinancerDto,
    meta?: any
  ) {
    try {
      const existing = await this.repo.findUnique("insurerFinancer", {
        where: { id: dto.id, isDeleted: false },
      });

      if (!existing) {
        throw ResponseFactory.notFound(`Financer with ID ${dto.id} not found`);
      }

      // Validate gInsurerId if provided
      if (dto.gInsurerId) {
        await this.grpcValidator.verify(
          "masters",
          "GetInsurer",
          { id: dto.gInsurerId },
          "insurer master",
          { returnData: true }
        );
      }

      // Validate gFinancerId if provided
      if (dto.gFinancerId) {
        await this.grpcValidator.verify(
          "masters",
          "GetGeneralFinancerListMaster",
          { id: dto.gFinancerId },
          "general financer",
          { returnData: true }
        );
      }

      const updated = await this.repo.update(
        "insurerFinancer",
        { id: dto.id },
        {
          gInsurerId: dto.gInsurerId,
          gFinancerId: dto.gFinancerId,
          code: dto.code,
          name: dto.name,
          isActive: dto.isActive,
          updatedBy: dto.updatedBy,
        }
      );
      this.logger.info(
        {
          action: "UPDATE_GENERAL_FINANCER_SUCCESS",
          financerId: dto.id,
          updatedFields: dto,
        },
        "Financer updated successfully"
      );
      await this.auditHelper
        .log({
          // entityTypeId: await this.entityTypeService.getEntityTypeId('generalFinancerList'),
          entityId: updated.id,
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
          this.logger.error({ action: "AUDIT_LOG_FAILED", error: err.message })
        );
      return this.enrichFinancerData(updated);
    } catch (error) {
      this.logger.error(
        {
          action: "UPDATE_GENERAL_FINANCER_ERROR",
          financerId: dto.id,
          error: error.message,
          stack: error.stack,
        },
        "Error updating financer record"
      );

      await this.auditHelper
        .log({
          // entityTypeId: await this.entityTypeService.getEntityTypeId('generalFinancerList'),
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

      throw error;
    }
  }

  async listFinancers(filters: {
    page: number;
    limit: number;
    searchTerm?: string;
    sortBy?: string;
    sortOrder?: "asc" | "desc";
    active?: boolean;
    dropdown?: boolean;
    createdBy?: string;
    updatedBy?: string;
    gInsurerId?: string;
    gFinancerId?: string;
  }) {
    try {
      const {
        page,
        limit,
        searchTerm,
        sortBy = "createdAt",
        sortOrder = "desc",
        active,
        dropdown = false,
        createdBy,
        updatedBy,
        gInsurerId,
        gFinancerId,
      } = filters;
      const skip = (page - 1) * limit;

      const allowedSortFields = ["name", "code", "createdAt", "updatedAt"];
      const orderField = allowedSortFields.includes(sortBy)
        ? sortBy
        : "createdAt";
      const orderDirection = sortOrder === "asc" ? "asc" : "desc";

      const where: any = { isDeleted: false };

      if (active !== undefined) where.isActive = active;
      if (createdBy) where.createdBy = createdBy;
      if (updatedBy) where.updatedBy = updatedBy;
      if (gInsurerId) where.gInsurerId = gInsurerId;
      if (gFinancerId) where.gFinancerId = gFinancerId;

      if (searchTerm) {
        where.OR = [
          { name: { contains: searchTerm, mode: "insensitive" } },
          { code: { contains: searchTerm, mode: "insensitive" } },
        ];
      }

      const selectFields = dropdown
        ? {
            id: true,
            gInsurerId: true,
            gFinancerId: true,
            code: true,
            name: true,
          }
        : {
            id: true,
            gInsurerId: true,
            gFinancerId: true,
            code: true,
            name: true,
            isActive: true,
            isDeleted: true,
            createdBy: true,
            updatedBy: true,
            createdAt: true,
            updatedAt: true,
          };

      const [items, totalItems] = await Promise.all([
        this.repo.findAll("insurerFinancer", {
          skip,
          take: limit,
          where,
          orderBy: { [orderField]: orderDirection },
          select: selectFields,
        }),
        this.repo.count("insurerFinancer", where),
      ]);

      // Enrich all items with additional data
      const enrichedItems = await Promise.all(
        items.map((item) => this.enrichFinancerData(item))
      );

      return { items: enrichedItems, totalItems };
    } catch (error) {
      ResponseFactory.internalError(
        `Failed to list financers: ${error.message}`
      );
    }
  }

  async deleteFinancer(ids: string[], meta?: any) {
    try {
      const existing: any = await this.repo.findAll("insurerFinancer", {
        where: {
          id: { in: ids },
          isDeleted: false,
        },
        select: { id: true },
      });
      const foundIds = existing.map((item) => item.id);

      if (existing.length !== ids.length) {
        const notFoundIds = ids.filter((id) => !foundIds.includes(id));
        throw ResponseFactory.notFound(
          `Financer(s) with ID(s) ${notFoundIds.join(", ")} not found or already deleted`
        );
      }

      // Soft delete by setting isDeleted to true
      await this.repo.updateMany(
        "insurerFinancer",
        { id: { in: ids } },
        {
          isDeleted: true,
          deletedAt: new Date(),
        }
      );
      this.logger.info(
        {
          action: "DELETE_GENERAL_FINANCER_SUCCESS",
          deletedIds: foundIds,
        },
        "Financer(s) soft deleted successfully"
      );

      await this.auditHelper
        .log({
          // entityTypeId: await this.entityTypeService.getEntityTypeId('generalDiscount'),
          entityId: foundIds.join(","),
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
      return { deleted: ids.length, ids };
    } catch (error) {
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
}
