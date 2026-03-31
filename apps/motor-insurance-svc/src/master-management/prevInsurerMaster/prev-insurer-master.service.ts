import { Inject, Injectable } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import {
  CreatePreviousInsurerMasterDto,
  UpdatePreviousInsurerMasterDto,
} from "../model/dtos/prev-insurer-master.dto";
import { BusinessType } from "../../../../../libs/shared/src/enums/business-type.enum";
import { RepositoryService } from "@app/shared/repositories/prisma.respository";
import { ResponseFactory } from "@app/shared";
import { DynamicGrpcValidationService } from "@app/shared/grpc/validation/dynamic-grpc-validation.service";
import { safe } from "@app/shared/utils/safe-execute";
import { AuditPublisher } from "@app/shared/audit-log/audit-publisher";
import type { Logger } from "pino";

@Injectable()
export class InsurerPreviousInsurerService {

  constructor(
    private readonly prisma: PrismaService,
    private readonly repo: RepositoryService,

    private readonly grpcValidator: DynamicGrpcValidationService,
    private readonly auditHelper: AuditPublisher,
    @Inject("LOGGER") private readonly logger: Logger
  ) {
  }

  private async enrichPreviousInsurerData(prevInsurer: any) {
    const [insurer, prevInsurerMaster] = await Promise.all([
      safe(this.grpcValidator.verify(
        "masters",
        "GetInsurer",
        { id: prevInsurer.gInsurerId },
        "insurer master",
        { returnData: true }
      )),
      safe(this.grpcValidator.verify(
        "masters",
        "GetInsurer",
        { id: prevInsurer.gPrevInsId },
        "previous insurer",
        { returnData: true }
      )),
    ]);

    return {
      ...prevInsurer,
      gInsurerName: insurer?.companyName ?? null,
      gPrevInsurerName: prevInsurerMaster?.companyName ?? null,
    };
  }

  async createPreviousInsurer(dto: CreatePreviousInsurerMasterDto, meta?: any) {
    try {
      if (dto.gInsurerId === dto.gPrevInsId) {
        throw ResponseFactory.conflict(
          "Insurer and Previous Insurer cannot be the same"
        );
      }

      const [insurer, prevInsurer] = await Promise.all([
        this.grpcValidator.verify(
          "masters",
          "GetInsurer",
          { id: dto.gInsurerId },
          "insurer master",
          { returnData: true }
        ),
        this.grpcValidator.verify(
          "masters",
          "GetInsurer",
          { id: dto.gPrevInsId },
          "previous insurer",
          { returnData: true }
        ),
      ]);

      const created = await this.prisma.insurerPreviousInsurer.create({
        data: {
          gInsurerId: dto.gInsurerId,
          gPrevInsId: dto.gPrevInsId,
          code: dto.code,
          prevInsurerName: dto.prevInsurerName,
          businessType: dto.businessType,
          isActive: dto.isActive ?? true,
          createdBy: dto.createdBy,
        },
      });
      await this.auditHelper.log({
        entityTypeId: 'insurerPreviousInsurer',
        entityId: created.id,
        actionDesc: 'CREATE',
        sourceService: 'motor-insurance-svc',
        severity: 'INFO',
        deltaData: created,
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
        performedByName: meta?.username,
        performedBy: meta?.createdBy,
        eventCategory: 'DOMAIN',
      }).catch(err => this.logger.error({ action: 'AUDIT_LOG_FAILED', error: err.message }));

      return {
        ...created,
        gInsurerName: insurer?.companyName ?? null,
        gPrevInsurerName: prevInsurer?.companyName ?? null,
      };
    } catch (error) {
      await this.auditHelper
        .log({
          entityTypeId: 'insurerPreviousInsurer',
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
        .catch((err) => console.error("Audit log failed", err));

      throw error
    }

  }

  async getPreviousInsurer(id: string, meta?: any) {
    try {
      const insurer = await this.prisma.insurerPreviousInsurer.findUnique({
        where: { id },
      });
      if (!insurer) {
        throw ResponseFactory.notFound(
          `Previous Insurer with ID ${id} not found`
        );
      }

      const enriched = await this.enrichPreviousInsurerData(insurer);

      if (!enriched.gInsurerName || !enriched.gPrevInsurerName) {
        throw ResponseFactory.notFound(
          `Previous Insurer with ID ${id} not found - Insurer or Previous Insurer not found`
        );
      }
      if (meta?.authorization) {
        await this.auditHelper.log({
          entityTypeId: 'insurerPreviousInsurer',
          actionDesc: "VIEW",
          sourceService: "motor-insurance-svc",
          severity: "INFO",
          deltaData: enriched,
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
      return enriched;
    } catch (error) {
      if (meta?.authorization) {
        await this.auditHelper.log({
          entityTypeId: 'insurerPreviousInsurer',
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
          .catch((err) => console.error("Audit log failed", err));
      }
      throw error
    }
  }

  async getPreviousInsurerByInsurerIds(gInsurerId: string, gPrevInsId: string, meta?: any) {
    console.log(gInsurerId, gPrevInsId, "fce");
    try {
      const insurer = await this.prisma.insurerPreviousInsurer.findFirst({
        where: { gInsurerId, gPrevInsId, isDeleted: false, isActive: true },
      });
      if (!insurer) {
        throw ResponseFactory.notFound(
          `Previous Insurer with gInsurerId ${gInsurerId} and gPrevInsId ${gPrevInsId} not found`
        );
      }

      const enriched = await this.enrichPreviousInsurerData(insurer);

      if (!enriched.gInsurerName || !enriched.gPrevInsurerName) {
        throw ResponseFactory.notFound(
          `Previous Insurer not found - Insurer or Previous Insurer not found`
        );
      }
      if (meta?.authorization) {
        await this.auditHelper.log({
          entityTypeId: 'insurerPreviousInsurer',
          actionDesc: "VIEW",
          sourceService: "motor-insurance-svc",
          severity: "INFO",
          deltaData: enriched,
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
      return enriched;
    } catch (error) {
      if (meta?.authorization) {
        await this.auditHelper.log({
          entityTypeId: 'insurerPreviousInsurer',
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
          .catch((err) => console.error("Audit log failed", err));
      }
      throw error
    }
  }

  async updatePreviousInsurer(
    dto: { id: string } & UpdatePreviousInsurerMasterDto, meta?: any
  ) {
    try {
      const existing = await this.prisma.insurerPreviousInsurer.findUnique({
        where: { id: dto.id },
      });
      if (!existing) {
        throw ResponseFactory.notFound(
          `Previous Insurer with ID ${dto.id} not found`
        );
      }

      const finalGInsurerId = dto.gInsurerId ?? existing.gInsurerId;
      const finalGPrevInsId = dto.gPrevInsId ?? existing.gPrevInsId;

      if (finalGInsurerId === finalGPrevInsId) {
        throw ResponseFactory.conflict(
          "Insurer and Previous Insurer cannot be the same"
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

      if (dto.gPrevInsId) {
        await this.grpcValidator.verify(
          "masters",
          "GetInsurer",
          { id: dto.gPrevInsId },
          "previous insurer",
          { returnData: true }
        );
      }

      const updated = await this.prisma.insurerPreviousInsurer.update({
        where: { id: dto.id },
        data: { ...dto, id: undefined },
      });
      await this.auditHelper
        .log({
          entityTypeId: 'insurerPreviousInsurer',
          actionDesc: "UPDATE",
          sourceService: "motor-insurance-svc",
          severity: "INFO",
          fullAfterData: updated,
          fullBeforeData: existing,
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: 'DOMAIN',
        })
        .catch((err) => console.error("Audit log failed", err));

      return this.enrichPreviousInsurerData(updated);
    } catch (error) {
      await this.auditHelper
        .log({
          entityTypeId: 'insurerPreviousInsurer',
          entityId: dto.id,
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
        .catch((err) => console.error("Audit log failed", err));

      throw error
    }
  }

  async listPreviousInsurers(filters: {
    page: number;
    limit: number;
    searchTerm?: string;
    sortBy?: string;
    sortOrder?: "asc" | "desc";
    active?: boolean;
    deleted?: boolean;
    dropdown?: boolean;
    businessType?: BusinessType;
    createdBy?: string;
    updatedBy?: string;
    gInsurerId?: string;
    gPrevInsId?: string;
  }) {
    try {
      const {
        page,
        limit,
        searchTerm,
        sortBy = "createdAt",
        sortOrder = "desc",
        active,
        deleted = false,
        dropdown = false,
        businessType,
        createdBy,
        updatedBy,
        gInsurerId,
        gPrevInsId,
      } = filters;
      const skip = (page - 1) * limit;
      const allowedSortFields = ["createdAt", "updatedAt"];
      const orderField = allowedSortFields.includes(sortBy)
        ? sortBy
        : "createdAt";
      const orderDirection = sortOrder === "asc" ? "asc" : "desc";

      const where: any = {};

      if (active !== undefined) where.isActive = active;
      if (deleted !== undefined) where.isDeleted = deleted;
      if (businessType) where.businessType = businessType;
      if (createdBy) where.createdBy = createdBy;
      if (updatedBy) where.updatedBy = updatedBy;
      if (gInsurerId) where.gInsurerId = gInsurerId;
      if (gPrevInsId) where.gPrevInsId = gPrevInsId;

      if (searchTerm) {
        where.OR = [
          { prevInsurerName: { contains: searchTerm, mode: "insensitive" } },
          { code: { contains: searchTerm, mode: "insensitive" } },
        ];
      }

      const selectFields = dropdown
        ? {
          id: true,
          gInsurerId: true,
          gPrevInsId: true,
          code: true,
          prevInsurerName: true,
          businessType: true,
        }
        : {
          id: true,
          gInsurerId: true,
          gPrevInsId: true,
          code: true,
          prevInsurerName: true,
          businessType: true,
          isActive: true,
          isDeleted: true,
          createdBy: true,
          updatedBy: true,
          deletedBy: true,
          createdAt: true,
          updatedAt: true,
          deletedAt: true,
        };

      const [items, totalItems] = await Promise.all([
        this.prisma.insurerPreviousInsurer.findMany({
          skip,
          take: limit,
          where,
          orderBy: { [orderField]: orderDirection },
          select: selectFields,
        }),
        this.prisma.insurerPreviousInsurer.count({ where }),
      ]);

      const enrichedItems = await Promise.all(
        items.map(async (item) => {
          try {
            const enriched = await this.enrichPreviousInsurerData(item);

            if (!enriched.gInsurerName || !enriched.gPrevInsurerName) {
              console.warn(`Previous Insurer ${item.id} skipped - Insurer or Previous Insurer not found`);
              return null;
            }

            return enriched;
          } catch (error) {
            console.error(`Error enriching previous insurer ${item.id}:`, error.message);
            return null;
          }
        })
      );

      const validItems = enrichedItems.filter(Boolean);

      const totalPages = Math.ceil(totalItems / limit);

      return {
        prevInsurers: validItems,
        totalItems: validItems.length,
        totalPages,
        currentPage: page,
      };
    } catch (error) {
      this.logger.error(
        {
          action: "LIST_PREVIOUS_INSURERS_ERROR",
          error: error.message,
          stack: error.stack,
          filters,

        },
        "Error occurred while listing previous insurer"
      );

      throw error;
    }
  }

  async deletePreviousInsurer(ids: string[], meta?: any) {
    try {
      if (!ids || ids.length === 0) {
        throw ResponseFactory.badRequest("No IDs provided for deletion");
      }

      const existingRecords = await this.prisma.insurerPreviousInsurer.findMany({
        where: { id: { in: ids } },
        select: { id: true },
      });
      const foundIds = existingRecords.map((record) => record.id);

      if (existingRecords.length !== ids.length) {
        const missingIds = ids.filter((id) => !foundIds.includes(id));
        throw ResponseFactory.notFound(
          `Previous Insurers with IDs ${missingIds.join(", ")} not found`
        );
      }

      await this.prisma.insurerPreviousInsurer.updateMany({
        where: { id: { in: ids } },
        data: {
          isDeleted: true,
          deletedAt: new Date(),
        },
      });
      await this.auditHelper
        .log({
          entityTypeId: 'insurerPreviousInsurer',
          entityId: foundIds.join(','),
          actionDesc: "DELETE",
          sourceService: "motor-insurance-svc",
          severity: "ERROR",
          deltaData: { deletedIds: foundIds },
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: 'DOMAIN',
        })
        .catch((err) => console.error("Audit log failed", err));

      return { message: "Previous Insurer deleted successfully" };
    } catch (error) {
      await this.auditHelper
        .log({
          entityTypeId: 'insurerPreviousInsurer',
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
        .catch((err) => console.error("Audit log failed", err));

      throw error
    }
  }


}
