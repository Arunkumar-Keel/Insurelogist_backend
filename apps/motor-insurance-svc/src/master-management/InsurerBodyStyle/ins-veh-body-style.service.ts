import { Inject, Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import {
  CreateInsurerVehBodyStyleDto,
  UpdateInsurerVehBodyStyleDto,
} from "../model/dtos/insurer-bank-style.dto";
import { AuditPublisher } from "@app/shared/audit-log/audit-publisher";
import type { Logger } from "pino";
import { RepositoryService } from "@app/shared/repositories/prisma.respository";
import { ResponseFactory } from "@app/shared";
import { DynamicGrpcValidationService } from "@app/shared/grpc/validation/dynamic-grpc-validation.service";
@Injectable()
export class InsurerVehicleBodyStyleService {
  private readonly repo: RepositoryService;

  constructor(
    private readonly prisma: PrismaService,
    private readonly grpcValidator: DynamicGrpcValidationService,
    private readonly auditHelper: AuditPublisher,
    @Inject("LOGGER") private readonly logger: Logger
  ) {
    this.repo = new RepositoryService(prisma);
  }

  private async enrichBodyStyleData(bodyStyle: any) {
    const [insurer, mBodyStyle] = await Promise.all([
      this.grpcValidator
        .verify(
          "masters",
          "GetInsurer",
          { id: bodyStyle.gInsurerId },
          "insurer master",
          { returnData: true }
        )
        .catch(() => null),
      this.grpcValidator
        .verify(
          "masters",
          "GetBodyStyle",
          { id: bodyStyle.mBodyStyleId },
          "motor body style",
          { returnData: true }
        )
        .catch(() => null),
    ]);

    return {
      ...bodyStyle,
      gInsurerName: insurer?.companyName ?? null,
      mBodyStleName: mBodyStyle?.name ?? null,
    };
  }

  async createVehicleBodyStyle(
    payload: { meta?: any } & CreateInsurerVehBodyStyleDto
  ) {
    const { meta, ...dto } = payload;
    try {
      const [insurer, isMBodyStyleExists] = await Promise.all([
        this.grpcValidator.verify(
          "masters",
          "GetInsurer",
          { id: dto.gInsurerId },
          "insurer master",
          { returnData: true }
        ),
        this.grpcValidator.verify(
          "masters",
          "GetBodyStyle",
          { id: dto.mBodyStyleId },
          "motor body style",
          { returnData: true }
        ),
      ]);

      const create: any = await this.repo.create("insurerBodyStyle", {
        gInsurerId: dto.gInsurerId,
        mBodyStyleId: dto.mBodyStyleId,
        code: dto.code,
        name: dto.name,
        iBodyTypeId: dto.iBodyTypeId,
        isActive: dto.isActive ?? true,
        createdBy: "user001",
      });
      this.logger.info({
        action: "CREATE_BODY_STYLE_SUCCESS",
        name: create.name,
        id: create.id,
        user: meta?.userId,
      });
      await this.auditHelper
        .log({
          entityTypeId: "insurerBodyStyle",
          actionDesc: "CREATE",
          entityId: create.id,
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
        .catch((err) => console.error("Audit log failed", err));
      return {
        ...create,
        gInsurerName: insurer.companyName || null,
        mBodyStleName: isMBodyStyleExists.name || null,
      };
    } catch (error) {
      this.logger.error({
        action: "CREATE_BODY_STYLE_ERROR",
        message: error.message,
        stack: error.stack,
        name: dto.name,
      });
      await this.auditHelper
        .log({
          entityTypeId: "insurerBodyStyle",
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
      throw error;
    }
  }

  async getVehicleBodyStyle(id: string, meta?: any) {
    try {
      const bodyStyle: any = await this.repo.findActiveById("insurerBodyStyle", id, undefined, {
        insurerBodyType: {
          select: {
            id: true,
            name: true,
            code: true,
            isDeleted: true,
          },
        },
      });
      if (!bodyStyle) {
        throw ResponseFactory.notFound(
          `Vehicle body style with ID ${id} not found`
        );
      }
      this.logger.info({
        action: "GET_BODY_STYLE_SUCCESS",
        id: bodyStyle.id,
        name: bodyStyle.name,
      });
      if (meta?.authorization) {
        await this.auditHelper.log({
          entityTypeId: "insurerBodyStyle",
          actionDesc: "VIEW",
          entityId: bodyStyle.id,
          sourceService: "motor-insurance-svc",
          severity: "INFO",
          deltaData: bodyStyle,
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: 'DOMAIN',
        })
          .catch((err) => console.error("Audit log failed", err));
      } const enriched = await this.enrichBodyStyleData(bodyStyle);
      if (!enriched.gInsurerName || !enriched.mBodyStleName) {
        return ResponseFactory.notFound(
          `Vehicle body style with ID ${id} not found`
        );

      }
      if (bodyStyle.iBodyTypeId && (!bodyStyle.insurerBodyType || bodyStyle.insurerBodyType.isDeleted)) {
        return ResponseFactory.notFound(
          `Vehicle body style with ID ${id} not found`
        );
      }

      return this.enrichBodyStyleData(bodyStyle);
    } catch (error) {
      this.logger.error({
        action: "GET_BODY_STYLE_ERROR",
        message: error.message,
        stack: error.stack,
        id,
      });
      if (meta?.authorization) {
        await this.auditHelper.log({
          entityTypeId: "insurerBodyStyle",
          actionDesc: "VIEW",
          entityId: id,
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
      throw error;
    }
  }

  async updateVehicleBodyStyle(
    dto: { id: string } & UpdateInsurerVehBodyStyleDto,
    meta?: any
  ) {
    const { id, ...updateData } = dto;
    try {
      const existing = await this.prisma.insurerBodyStyle.findUnique({
        where: { id: dto.id, isDeleted: false },
      });
      if (!existing) {
        throw ResponseFactory.notFound(
          `Vehicle body style with ID ${dto.id} not found`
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

      if (dto.mBodyStyleId) {
        await this.grpcValidator.verify(
          "masters",
          "GetBodyStyle",
          { id: dto.mBodyStyleId },
          "motor body style",
          { returnData: true }
        );
      }

      const updated: any = await this.repo.update(
        "insurerBodyStyle",
        { id: dto.id },
        {
          gInsurerId: dto.gInsurerId,
          mBodyStyleId: dto.mBodyStyleId,
          code: dto.code,
          name: dto.name,
          iBodyTypeId: dto.iBodyTypeId,
          isActive: dto.isActive,
          updatedBy: "useroo2",
          updatedAt: new Date(),
        }
      );
      this.logger.info({
        action: "UPDATE_BODY_STYLE_SUCCESS",
        id: updated.id,
        name: updated.name,
      });
      await this.auditHelper
        .log({
          actionDesc: "UPDATE",
          entityId: updated.id,
          entityTypeId: "insurerBodyStyle",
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
        .catch((err) => console.error("Audit log failed", err));
      return this.enrichBodyStyleData(updated);
    } catch (error) {
      this.logger.error({
        action: "UPDATE_BODY_STYLE_ERROR",
        message: error.message,
        stack: error.stack,
        id,
      });

      await this.auditHelper
        .log({
          actionDesc: "UPDATE",
          entityId: id,
          entityTypeId: "insurerBodyStyle",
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
      throw error;
    }
  }

  async listVehicleBodyStyle(filters: {
    page: number;
    limit: number;
    searchTerm?: string;
    sortBy?: string;
    sortOrder?: "asc" | "desc";
    isActive?: boolean;
    dropdown?: boolean;
    createdBy?: string;
    updatedBy?: string;
    gInsurerId?: string;
    mBodyStyleId?: string;
    iBodyTypeId?: string;
  }) {
    try {
      const {
        page,
        limit,
        searchTerm,
        sortBy = "createdAt",
        sortOrder = "desc",
        isActive,
        dropdown = false,
        createdBy,
        updatedBy,
        gInsurerId,
        mBodyStyleId,
        iBodyTypeId,
      } = filters;

      // Handle pagination for dropdown
      const skip = dropdown ? undefined : (page - 1) * limit;
      const take = dropdown ? undefined : limit;

      const allowedSortFields = ["name", "code", "createdAt", "updatedAt"];
      const orderField = allowedSortFields.includes(sortBy)
        ? sortBy
        : "createdAt";
      const orderDirection = sortOrder === "asc" ? "asc" : "desc";

      const where: any = { isDeleted: false };

      if (createdBy) where.createdBy = createdBy;
      if (updatedBy) where.updatedBy = updatedBy;
      if (gInsurerId) where.gInsurerId = gInsurerId;
      if (mBodyStyleId) where.mBodyStyleId = mBodyStyleId;
      if (iBodyTypeId) where.iBodyTypeId = iBodyTypeId;
      if (isActive !== undefined) where.isActive = isActive;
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
          mBodyStyleId: true,
          code: true,
          name: true,
        }
        : {
          id: true,
          gInsurerId: true,
          mBodyStyleId: true,
          code: true,
          name: true,
          iBodyTypeId: true,
          isActive: true,
          isDeleted: true,
          createdBy: true,
          updatedBy: true,
          createdAt: true,
          updatedAt: true,
          insurerBodyType: {
            select: {
              id: true,
              name: true,
              code: true,
              isDeleted: true
            }
          },
        };

      // Use proper typing for Promise.all
      const [items, totalItems] = await Promise.all([
        this.repo.findAll("insurerBodyStyle", {
          skip,
          take,
          where,
          orderBy: { [orderField]: orderDirection },
          select: selectFields,
        }),
        dropdown ? Promise.resolve(0) : this.repo.count("insurerBodyStyle", where),
      ]);

      // Enrich items with additional data
      const enrichedItems = await Promise.all(
        items.map((item) => this.enrichBodyStyleData(item))
      );

      // Filter out invalid items (where enrichment failed)
      const validItems = enrichedItems.filter((item: any) =>
        item.gInsurerName && item.mBodyStleName
      );
      const totalValidItems = validItems.length;

      return {
        items: validItems,
        totalItems: totalValidItems
      };
    } catch (error) {
      this.logger.error(
        {
          action: "LIST_INSURER_BODY_STYLE_ERROR",
          error: error.message,
          stack: error.stack,
          filters,

        },
        "Error occurred while listing insurer body style"
      );

      throw error;
    }
  }

  async deleteVehicleBodyStyle(ids: string[], meta?: any) {
    try {
      const existing: any = await this.repo.findAll("insurerBodyStyle", {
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
          `Vehicle body style(s) with ID(s) ${notFoundIds.join(", ")} not found or already deleted`
        );
      }

      await this.repo.updateMany(
        "insurerBodyStyle",
        { id: { in: ids } },
        {
          isDeleted: true,
          deletedAt: new Date(),
          deletedBy: "user001",
        }
      );
      this.logger.info(
        { action: "DELETE_BODY_TYPE_SUCCESS", ids: foundIds },
        "body type(s) marked as deleted successfully"
      );
      await this.auditHelper
        .log({
          entityTypeId: "insurerBodyStyle",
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
        .catch((err) => console.error("Audit log failed", err));
    } catch (error) {
      this.logger.error(
        {
          action: "DELETE_BODYTYPE_ERROR",
          error: error.message,
          stack: error.stack,
        },
        "Error occurred while deleting insurer"
      );
      await this.auditHelper
        .log({
          entityTypeId: "insurerBodyStyle",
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
      throw error;
    }
  }



}
