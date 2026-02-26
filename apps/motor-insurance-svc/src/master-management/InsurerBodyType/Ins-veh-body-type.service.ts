import { Inject, Injectable } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import {
  CreateInsurerVehBodyTypeDto,
  UpdateInsurerVehBodyTypeDto,
} from "../model/dtos/insurer-veh-body-type.dto";
import { AuditPublisher } from "@app/shared/audit-log/audit-publisher";
import type { Logger } from "pino";
import { ResponseFactory } from "@app/shared";
import { ResponseMessages } from "@app/shared/utils/response-messages";
import { RepositoryService } from "@app/shared/repositories/prisma.respository";
import { DynamicGrpcValidationService } from "@app/shared/grpc/validation/dynamic-grpc-validation.service";
import { safe } from "@app/shared/utils/safe-execute";
@Injectable()
export class InsurerVehicleBodyTypeService {

  constructor(
    private readonly prisma: PrismaService,
    private readonly repo: RepositoryService,
    private readonly grpcValidator: DynamicGrpcValidationService,
    private readonly auditHelper: AuditPublisher,
    @Inject("LOGGER") private readonly logger: Logger
  ) { }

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
          entityTypeId: 'insurerBodyType',
          entityId: bodyType.id,
          actionDesc: "CREATE",
          sourceService: "motor-insurance-svc",
          severity: "INFO",
          deltaData: bodyType,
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
          entityTypeId: 'insurerBodyType',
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

  async getVehicleBodyType(id: string, meta?: any) {
    try {
      const bodyType: any = await this.repo.findUnique("insurerBodyType", {
        where: { id },
      });

      if (!bodyType) {
        return ResponseFactory.notFound(
          `Vehicle body type with ID ${id} not found`
        );
      }

      const [insurer, motorBodyType] = await Promise.all([
        bodyType.gInsurerId ? safe(this.grpcValidator.verify(
          "masters",
          "GetInsurer",
          { id: bodyType.gInsurerId },
          "insurer master",
          { returnData: true }
        )) : null,



        bodyType.mBodyTypeId ? safe(this.grpcValidator.verify(
          "masters",
          "GetBodyType",
          { id: bodyType.mBodyTypeId },
          "base motor body style",
          { returnData: true }
        )) : null,
      ]);
      if (!insurer?.companyName) {
        return ResponseFactory.notFound(
          `Vehicle body type with ID ${id} not found`
        );
      }
      if (!motorBodyType?.name) {
        return ResponseFactory.notFound(
          `Vehicle body type with ID ${id} not found`
        );
      }
      this.logger.info({
        action: "GET_BODY_TYPE_SUCCESS",
        id: bodyType.id,
        name: bodyType.name,
        user: meta?.userId,
      });
      if (meta?.authorization) {
        await this.auditHelper.log({
          entityTypeId: 'insurerBodyType',
          actionDesc: "VIEW",
          entityId: bodyType.id,
          sourceService: "motor-insurance-svc",
          severity: "INFO",
          deltaData: bodyType,
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: 'DOMAIN',
        })
          .catch((err) => console.error("Audit log failed", err));
      } return {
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
      if (meta?.authorization) {
        await this.auditHelper.log({
          entityTypeId: 'insurerBodyType',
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


   async getBodyType(id: string, gInsurerId: string) {
    try {
      const bodyType: any = await this.repo.findFirst("insurerBodyType", 
       { id ,gInsurerId},
      );
      if (!bodyType) {
        return ResponseFactory.notFound(
          `Vehicle body type with ID ${id} not found`
        );
      }

     
      
       return {
        ...bodyType,
       
      };
    } catch (error) {
      this.logger.error({
        action: "GET_BODY_TYPE_ERROR",
        message: error.message,
        stack: error.stack,
        id,
      });
     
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
          entityTypeId: 'insurerBodyType',
          actionDesc: "UPDATE",
          entityId: updated.id,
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
          entityTypeId: 'insurerBodyType',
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
    createdBy?: string;
    updatedBy?: string;
    gInsurerId?: string;
    mBodyTypeId?: string;
    code?: string;
  }) {
    try {
      const {
        page,
        limit,
        searchTerm,
        sortBy = "createdAt",
        sortOrder = "desc",
        isActive = true,
        dropdown = false,
        createdBy,
        updatedBy,
        gInsurerId,
        mBodyTypeId,
        code
      } = filters;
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
      if (mBodyTypeId) where.mBodyTypeId = mBodyTypeId;
      if (code) where.code = code;

      if (isActive !== undefined) where.isActive = isActive;
      if (searchTerm) {
        where.OR = [
          { name: { contains: searchTerm, mode: "insensitive" } },
          { code: { contains: searchTerm, mode: "insensitive" } },
        ];
      }
      if (isActive !== undefined) where.isActive = isActive;
      if (searchTerm) {
        where.OR = [
          { name: { contains: searchTerm, mode: "insensitive" } },
          { code: { contains: searchTerm, mode: "insensitive" } },
        ];
      }

      const [items, totalItems]: any = await Promise.all([
        this.repo.findAll("insurerBodyType", {
          skip,
          take,
          where,
          orderBy: { [orderField]: orderDirection },
        }),
        dropdown ? Promise.resolve(0) : this.repo.count("insurerBodyType", where),
      ]);

      const gInsurerIds = [...new Set(items.map((item) => item.gInsurerId).filter(Boolean))];
      const mBodyTypeIds = [...new Set(items.map((item) => item.mBodyTypeId).filter(Boolean))];

      const [insurers, motorBodyTypes] = await Promise.all([
        Promise.all(
          gInsurerIds.map((id) =>
            this.grpcValidator
              .verify("masters", "GetInsurer", { id }, "insurer master", {
                returnData: true,
              })
              .catch(() => null)
          )
        ),
        Promise.all(
          mBodyTypeIds.map((id) =>
            this.grpcValidator
              .verify("masters", "GetBodyType", { id }, "base motor body style", {
                returnData: true,
              })
              .catch(() => null)
          )
        ),
      ]);

      const enhancedItems = items.map((item) => {
        const insurer = insurers.find((i) => i && i.id === item.gInsurerId);
        const motorBodyType = motorBodyTypes.find((m) => m && m.id === item.mBodyTypeId);

        return {
          ...item,
          generalInsurerName: insurer?.companyName || null,
          motorBodyTypeName: motorBodyType?.name || null,
        };
      });

      const validItems = enhancedItems.filter((item) => {
        return item.generalInsurerName && item.motorBodyTypeName;
      });

      const responseItems = validItems.map((item) =>
        dropdown
          ? {
            id: item.id,
            name: item.name,
            code: item.code,
            generalInsurerName: item.generalInsurerName,
            motorBodyTypeName: item.motorBodyTypeName,
          }
          : item
      );

      return dropdown
        ? {
          items: responseItems,
          totalItems: responseItems.length,
          currentPage: 1,
          totalPages: 1,
          limit: responseItems.length,
        }
        : {
          items: responseItems,
          totalItems: responseItems.length,
          currentPage: page,
          totalPages: Math.ceil(totalItems / limit),
          limit,
        };
    }
    catch (error) {
      this.logger.error(
        {
          action: "LIST_INSURER_BODY_STYLE_ERROR",
          error: error.message,
          stack: error.stack,
          filters,

        },
        "Error occurred while listing insurer body type"
      );

      throw error;
    }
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
          entityTypeId: 'insurerBodyType',
          entityId: foundIds.join(","),
          actionDesc: "DELETE",
          sourceService: "motor-insurance-svc",
          severity: "INFO",
          metadata: { deletedIds: foundIds },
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
          entityTypeId: 'insurerBodyType',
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



}
