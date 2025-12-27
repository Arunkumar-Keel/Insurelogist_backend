import { Inject, Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import {
  CreateInsurerVehBodyTypeDto,
  UpdateInsurerVehBodyTypeDto,
} from "../model/dtos/insurer-veh-body-type.dto";
import { RpcException } from "@nestjs/microservices";
import { AuditPublisher } from "@app/shared/audit-log/audit-publisher";
import type { Logger } from "pino";
import { ResponseFactory } from "@app/shared";
import { ResponseMessages } from "@app/shared/utils/response-messages";
import { RepositoryService } from "@app/shared/repositories/prisma.respository";
import { DynamicGrpcValidationService } from "@app/shared/grpc/validation/dynamic-grpc-validation.service";
@Injectable()
export class InsurerVehicleBodyTypeService {
  private readonly repo: RepositoryService;

  constructor(
    private readonly prisma: PrismaService,
    private readonly grpcValidator: DynamicGrpcValidationService,
    private readonly auditHelper: AuditPublisher,
    @Inject("LOGGER") private readonly logger: Logger
  ) {
    this.repo = new RepositoryService(prisma);
  }

  async createVehicleBodyType(
    payload: { meta?: any } & CreateInsurerVehBodyTypeDto
  ) {
    const { meta, ...dto } = payload;
    try {
      const isInsurerExits = await this.grpcValidator.verify(
        "masters",
        "GetInsurer",
        { id: dto.gInsurerId },
        "insurer master",
        { returnData: true }
      );

      const isMotorBodyTypeExists = await this.grpcValidator.verify(
        "masters",
        "GetBodyType",
        { id: dto.mBodyTypeId },
        "base motor body style",
        { returnData: true }
      );

      const bodyType: any = await this.repo.create("insurerBodyType", {
        gInsurerId: dto.gInsurerId,
        mBodyTypeId: dto.mBodyTypeId,
        code: dto.code,
        name: dto.name,
        isActive: dto.isActive ?? true,
        createdBy: dto.createdBy,
      });
      this.logger.info({
        action: "CREATE_BODY_TYPE_SUCCESS",
        name: bodyType.name,
        id: bodyType.id,
        user: meta?.userId,
      });
      await this.auditHelper
        .log({
          // entityTypeId: await this.entityTypeService.getEntityTypeId('generalDiscount'),
          entityId: bodyType.id,
          actionDesc: "CREATE",
          sourceService: "insurer-service",
          severity: "INFO",
          fullAfterData: bodyType,
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
        })
        .catch((err) => console.error("Audit log failed", err));
      return {
        ...bodyType,
        generalInsurerName: isInsurerExits.companyName || "UNDEFINED",
        motorBodyTypeName: isMotorBodyTypeExists.name || "UNDEFINED",
      };
    } catch (error) {
      this.logger.error({
        action: "CREATE_BODY_TYPE_ERROR",
        message: error.message,
        stack: error.stack,
        user: meta?.userId,
      });
      await this.auditHelper
        .log({
          // entityTypeId: await this.entityTypeService.getEntityTypeId('generalDiscount'),
          actionDesc: "CREATE",
          sourceService: "insurer-service",
          severity: "ERROR",
          metadata: { error: error.message, stack: error.stack },
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
        })
        .catch((err) => console.error("Audit log failed", err));

      throw error;
    }
  }

  async getVehicleBodyType(id: string, meta?: any) {
    try {
      const bodyType: any = await this.repo.findUnique("insurerBodyType", {
        where: { id },
      });

      if (!bodyType) {
        throw ResponseFactory.notFound(
          `Vehicle body type with ID ${id} not found`
        );
      }

      let insurer: any = null;
      let motorBodyType: any = null;

      try {
        insurer = await this.grpcValidator.verify(
          "masters",
          "GetInsurer",
          { id: bodyType.gInsurerId },
          "insurer master",
          { returnData: true }
        );
      } catch (err) {
        insurer = { companyName: "UNDEFINED" };
      }

      try {
        motorBodyType = await this.grpcValidator.verify(
          "masters",
          "GetBodyType",
          { id: bodyType.mBodyTypeId },
          "base motor body style",
          { returnData: true }
        );
      } catch (err) {
        motorBodyType = { name: "UNDEFINED" };
      }
      this.logger.info({
        action: "GET_BODY_TYPE_SUCCESS",
        id: bodyType.id,
        name: bodyType.name,
        user: meta?.userId,
      });
      await this.auditHelper
        .log({
          actionDesc: "VIEW",
          entityId: bodyType.id,
          sourceService: "master-service",
          severity: "INFO",
          fullAfterData: bodyType,
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
        })
        .catch((err) => console.error("Audit log failed", err));
      return {
        ...bodyType,
        generalInsurerName: insurer?.companyName || "UNDEFINED",
        motorBodyTypeName: motorBodyType?.name || "UNDEFINED",
      };
    } catch (error) {
      this.logger.error({
        action: "GET_BODY_TYPE_ERROR",
        message: error.message,
        stack: error.stack,
        id,
      });
      await this.auditHelper
        .log({
          actionDesc: "VIEW",
          entityId: id,
          sourceService: "master-service",
          severity: "ERROR",
          metadata: { error: error.message, stack: error.stack },
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
        })
        .catch((err) => console.error("Audit log failed", err));

      throw error;
    }
  }

  async updateVehicleBodyType(
    dto: { id: string } & UpdateInsurerVehBodyTypeDto,
    meta?: any
  ) {
    try {
      const existing = await this.repo.findUnique("insurerBodyType", {
        where: { id: dto.id },
      });

      if (!existing) {
        throw ResponseFactory.notFound(
          `Vehicle body type with ID ${dto.id} not found`
        );
      }

      const updated = await this.prisma.insurerBodyType.update({
        where: { id: dto.id },
        data: {
          gInsurerId: dto.gInsurerId,
          mBodyTypeId: dto.mBodyTypeId,
          code: dto.code,
          name: dto.name,
          isActive: dto.isActive,
          updatedBy: dto.updatedBy,
        },
      });

      let insurer: any = null;
      let motorBodyType: any = null;

      try {
        insurer = await this.grpcValidator.verify(
          "masters",
          "GetInsurer",
          { id: updated.gInsurerId },
          "insurer master",
          { returnData: true }
        );
      } catch (err) {
        insurer = { companyName: "UNDEFINED" };
      }

      try {
        motorBodyType = await this.grpcValidator.verify(
          "masters",
          "GetBodyType",
          { id: updated.mBodyTypeId },
          "base motor body style",
          { returnData: true }
        );
      } catch (err) {
        motorBodyType = { name: "UNDEFINED" };
      }
      this.logger.info({
        action: "UPDATE_BODY_TYPE_SUCCESS",
        id: updated.id,
        name: updated.name,
      });

      await this.auditHelper
        .log({
          actionDesc: "UPDATE",
          entityId: updated.id,
          sourceService: "master-service",
          severity: "INFO",
          fullBeforeData: existing,
          fullAfterData: updated,
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
        })
        .catch((err) => console.error("Audit log failed", err));

      return {
        ...updated,
        generalInsurerName: insurer?.companyName || "UNDEFINED",
        motorBodyTypeName: motorBodyType?.name || "UNDEFINED",
      };
    } catch (error) {
      this.logger.error({
        action: "UPDATE_BODY_TYPE_ERROR",
        message: error.message,
        stack: error.stack,
        user: meta?.userId,
      });
      await this.auditHelper
        .log({
          actionDesc: "UPDATE",
          sourceService: "master-service",
          severity: "ERROR",
          metadata: { error: error.message, stack: error.stack },
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
        })
        .catch((err) => console.error("Audit log failed", err));

      throw error;
    }
  }

  async listVehicleBodyType(filters: {
    page: number;
    limit: number;
    searchTerm?: string;
    sortBy?: string;
    sortOrder?: "asc" | "desc";
    isActive?: boolean;
    dropdown?: boolean;
  }) {
    const {
      page,
      limit,
      searchTerm,
      sortBy = "createdAt",
      sortOrder = "desc",
      isActive,
      dropdown = false,
    } = filters;

    const skip = (page - 1) * limit;
    const allowedSortFields = ["name", "code", "createdAt", "updatedAt"];
    const orderField = allowedSortFields.includes(sortBy)
      ? sortBy
      : "createdAt";
    const orderDirection = sortOrder === "asc" ? "asc" : "desc";

    const where: any = { isDeleted: false };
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
          mBodyTypeId: true,
          code: true,
          name: true,
        }
      : {
          id: true,
          gInsurerId: true,
          mBodyTypeId: true,
          code: true,
          name: true,
          isActive: true,
          createdBy: true,
          updatedBy: true,
          createdAt: true,
          updatedAt: true,
        };

    const [items, totalItems]: any = await Promise.all([
      this.repo.findAll("insurerBodyType", {
        skip,
        take: limit,
        where,
        orderBy: { [orderField]: orderDirection },
        select: selectFields,
      }),
      this.repo.count("insurerBodyType", where),
    ]);

    const enhancedItems = await Promise.all(
      items.map(async (item) => {
        let insurer: any = null;
        let motorBodyType: any = null;

        try {
          insurer = await this.grpcValidator.verify(
            "masters",
            "GetInsurer",
            { id: item.gInsurerId },
            "insurer master",
            { returnData: true }
          );
        } catch (err) {
          insurer = { companyName: "UNDEFINED" };
        }

        try {
          motorBodyType = await this.grpcValidator.verify(
            "masters",
            "GetBodyType",
            { id: item.mBodyTypeId },
            "base motor body style",
            { returnData: true }
          );
        } catch (err) {
          motorBodyType = { name: "UNDEFINED" };
        }

        return {
          ...item,
          generalInsurerName: insurer?.companyName || "UNDEFINED",
          motorBodyTypeName: motorBodyType?.name || "UNDEFINED",
        };
      })
    );

    return { items: enhancedItems, totalItems };
  }

  async deleteVehicleBodyType(ids: string[], meta?: any) {
    try {
      const existing: any = await this.repo.findAll("insurerBodyType", {
        where: {
          id: { in: ids },
          isDeleted: false,
        },
        select: { id: true },
      });

      const foundIds = existing.map((item) => item.id);

      if (foundIds.length !== ids.length) {
        const notFoundIds = ids.filter((id) => !foundIds.includes(id));
        throw ResponseFactory.notFound(
          `Vehicle body type(s) with ID(s) ${notFoundIds.join(", ")} not found`
        );
      }

      await this.repo.updateMany(
        "insurerBodyType",
        { id: { in: foundIds } },
        { isDeleted: true }
      );

      await this.auditHelper
        .log({
          // entityTypeId: await this.entityTypeService.getEntityTypeId('generalDiscount'),
          entityId: foundIds.join(","),
          actionDesc: "DELETE",
          sourceService: "master-service",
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

      this.logger.info(
        { action: "DELETE_BODYTYPE_SUCCESS", deletedIds: foundIds },
        "Vehicle body type(s) deleted successfully"
      );

      return ResponseFactory.success(
        { deletedCount: foundIds.length },
        ResponseMessages.BODY_TYPE.DELETE_SUCCESS
      );
    } catch (error) {
      this.logger.error(
        {
          action: "DELETE_BODYTYPE_ERROR",
          error: error.message,
          stack: error.stack,
        },
        "Error occurred while deleting insurer body type(s)"
      );

      await this.auditHelper
        .log({
          actionDesc: "DELETE",
          sourceService: "master-service",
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
