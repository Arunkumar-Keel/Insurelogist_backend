import { Inject, Injectable } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import {
  CreateInsurerDistrictDto,
  UpdateInsurerDistrictDto,
} from "./dto/insurer-district.dto";
import { buildQueryOptions } from "@app/shared/utils/query-utils";
import type { Logger } from "pino";
import { AuditPublisher } from "@app/shared/audit-log/audit-publisher";
import { RepositoryService } from "@app/shared/repositories/prisma.respository";
import { ResponseFactory } from "@app/shared";
import { DynamicGrpcValidationService } from "@app/shared/grpc/validation/dynamic-grpc-validation.service";

@Injectable()
export class InsurerDistrictService {
  private readonly repo: RepositoryService;
  constructor(
    private readonly prisma: PrismaService,
    private readonly grpcValidator: DynamicGrpcValidationService,
    private readonly auditHelper: AuditPublisher,
    @Inject("LOGGER") private readonly logger: Logger
  ) {
    this.repo = new RepositoryService(prisma);
  }

  /**
   * Helper method to enrich district data with gRPC names and state info
   */
  private async enrichDistrictWithNames(district: any) {
    try {
      const [insurer, generalDistrict, state] = await Promise.all([
        this.grpcValidator
          .verify(
            "masters",
            "GetInsurer",
            { id: district.gInsurerId },
            "insurer master",
            { returnData: true }
          )
          .catch(() => null),
        this.grpcValidator
          .verify(
            "masters",
            "GetGeneralDistrict",
            { id: district.gDistrictId },
            "general district",
            { returnData: true }
          )
          .catch(() => null),
        // Fetch state data from database
        this.prisma.insurerState
          .findUnique({
            where: { id: district.iStateId, isDeleted: false },
            select: {
              id: true,
              name: true,
              code: true,
              stateCode: true,
            },
          })
          .catch(() => null),
      ]);

      return {
        ...district,
        gInsurerName: insurer?.companyName || null,
        gDistrictName:
          generalDistrict?.name || generalDistrict?.districtName || null,
        insurerState: state || null,
      };
    } catch (error) {
      this.logger.error({
        action: "ENRICH_DISTRICT_ERROR",
        districtId: district?.id,
        error: error.message,
      });
      return {
        ...district,
        gInsurerName: null,
        gDistrictName: null,
        insurerState: null,
      };
    }
  }

  async createDistrict(payload: { meta?: any } & CreateInsurerDistrictDto) {
    const { meta, ...dto } = payload;
    try {
      const insurer = await this.grpcValidator.verify(
        "masters",
        "GetInsurer",
        { id: dto.gInsurerId },
        "insurer master",
        { returnData: true }
      );

      const district = await this.grpcValidator.verify(
        "masters",
        "GetGeneralDistrict",
        { id: dto.gDistrictId },
        "general district",
        { returnData: true }
      );

      const isInsurerStateExists = await this.repo.findFirst("insurerState", {

        id: dto.iStateId,
        isDeleted: false,
      });

      if (!isInsurerStateExists) {
        this.logger.warn({
          action: "CREATE_DISTRICT_STATE_NOT_FOUND",
          name: dto.name,
          stateId: dto.iStateId,
        });
        return ResponseFactory.notFound(`Insurer state does not exist`);
      }

      const existingDistrict = await this.repo.findFirst("insurerDistrict", {
        iStateId: dto.iStateId,
        isDeleted: false,
        name: dto.name,
      });

      if (existingDistrict) {
        return ResponseFactory.badRequest(
          `District "${dto.name}" already exists in this state`
        );
      }
      const duplicateByMaster = await this.repo.findFirst("insurerDistrict", {
        gInsurerId: dto.gInsurerId,
        gDistrictId: dto.gDistrictId,
        isDeleted: false,
      });
      if (duplicateByMaster) {
        return ResponseFactory.conflict(
          "District mapping already exists for this insurer"
        );
      }

      const createdDistrict: any = await this.repo.create("insurerDistrict", {
        gInsurerId: dto.gInsurerId,
        gDistrictId: dto.gDistrictId,
        code: dto.code,
        name: dto.name,
        iStateId: dto.iStateId,
        isActive: dto.isActive ?? true,
        isDeleted: dto.isDeleted ?? false,
        createdBy: dto.createdBy || null,
      });

      this.logger.info(
        {
          action: "CREATE_INSURER_DISTRICT_SUCCESS",
          id: createdDistrict.id,
        },
        "District created"
      );

      await this.auditHelper
        .log({
          entityId: createdDistrict.id,
          entityTypeId: 'insurerDistrict',
          actionDesc: "CREATE",
          sourceService: "motor-insurance-svc",
          severity: "INFO",
          fullBeforeData: null,
          deltaData: createdDistrict,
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

      return {
        ...createdDistrict,
        gInsurerName: insurer?.companyName || null,
        gDistrictName: district?.name || district?.districtName || null,
        insurerState: isInsurerStateExists, // Return full state object
      };
    } catch (err) {
      await this.auditHelper
        .log({
          entityTypeId: 'insurerDistrict',
          actionDesc: "CREATE",
          sourceService: "motor-insurance-svc",
          severity: "ERROR",
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          metadata: { error: err.message, stack: err.stack },
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: 'DOMAIN',
        })
        .catch((err) =>
          this.logger.error({ action: "AUDIT_LOG_FAILED", error: err.message })
        );

      if (err) throw err;
      this.logger.error({
        action: "CREATE_DISTRICT_ERROR",
        error: err.message,
        stack: err.stack,
      });

      return ResponseFactory.internalError(err.message || "Internal server error");
    }
  }

  async getDistrict(id: string, meta?: any) {
    try {
      const district: any = await this.repo.findActiveById<any>("insurerDistrict",
        id,

      );

      if (!district) {
        this.logger.warn(
          {
            action: "GET_INSURER_DISTRICT_NOT_FOUND",
            id,
          },
          "Insurer District not found"
        );

        return ResponseFactory.notFound(
          `Insurer District with ID ${id} not found`
        );
      }

      this.logger.info(
        {
          action: "GET_INSURER_DISTRICT_SUCCESS",
          id,
          districtName: district.name,
        },
        "Insurer District details fetched successfully"
      );
      if (meta?.authorization) {
        await this.auditHelper.log({
          entityTypeId: 'insurerDistrict',
          entityId: id,
          actionDesc: "VIEW",
          sourceService: "motor-insurance-svc",
          severity: "INFO",
          fullBeforeData: null,
          deltaData: district,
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
      const enriched = await this.enrichDistrictWithNames(district);

      if (district.gInsurerId && !enriched.gInsurerName) {
        return ResponseFactory.notFound(
          `Insurer District with ID ${id} not found`
        );
      }

      if (district.gDistrictId && !enriched.gDistrictName) {
        return ResponseFactory.notFound(
          `Insurer District with ID ${id} not found`
        );
      }

      if (district.iStateId && !enriched.insurerState) {
        return ResponseFactory.notFound(
          `Insurer District with ID ${id} not found`
        );
      }
      return await this.enrichDistrictWithNames(district);
    } catch (error) {
      this.logger.error(
        {
          action: "GET_DISTRICT_ERROR",
          id,
          error: error.message,
          stack: error.stack,
        },
        "Error while fetching district"
      );
      if (meta?.authorization) {
        await this.auditHelper.log({
          entityTypeId: 'insurerDistrict',
          entityId: id,
          actionDesc: "VIEW",
          sourceService: "motor-insurance-svc",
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
          .catch((err) =>
            this.logger.error({ action: "AUDIT_LOG_FAILED", error: err.message })
          );
      }
      throw error;
    }
  }

  async listDistricts(
    page = 1,
    limit = 10,
    iStateId?: string,
    gInsurerId?: string,
    filters: Record<string, any> = {},
    sortBy = "name",
    sortOrder: "asc" | "desc" = "asc",
    searchTerm?: string,
    dropdown = false
  ) {
    try {
      const parsedPage = Number(page);
      const parsedLimit = Number(limit);

      const allFilters = { ...filters, iStateId, gInsurerId };
      const { where, orderBy, take, skip } = buildQueryOptions({
        entityName: "insurerDistrict",
        filters: allFilters,
        sortBy,
        sortOrder,
        searchTerm,
        page: parsedPage,
        limit: parsedLimit,
        dropdown,
      });

      const finalWhere = {
        ...where,
        isDeleted: false,
      };

      const [items, total] = await this.prisma.$transaction([
        this.prisma.insurerDistrict.findMany({
          where: finalWhere,
          orderBy,
          take: dropdown ? undefined : take,
          skip: dropdown ? 0 : skip,
          select: dropdown ? {
            id: true,
            name: true,
            code: true,
            iStateId: true,
            gInsurerId: true,
            gDistrictId: true,
          } : undefined,
        }),
        this.prisma.insurerDistrict.count({ where: finalWhere }),
      ]);

      const enrichedItems = await Promise.all(
        items.map((item) => this.enrichDistrictWithNames(item))
      );

      const validItems = enrichedItems.filter((item) =>
        item.gInsurerName && item.gDistrictName && (!dropdown || item.insurerState)
      );

      return {
        items: validItems,
        total,
        currentPage: dropdown ? 1 : parsedPage,
        totalPages: dropdown ? 1 : Math.ceil(total / parsedLimit),
        limit: parsedLimit,
      };
    } catch (error) {
      this.logger.error(
        {
          action: "LIST_DISTRICT_ERROR",
          error: error.message,
          stack: error.stack,
          filters,
          page,
          limit,
        },
        "Error occurred while listing insurer district"
      );

      throw error;
    }
  }

  async updateDistrict(id: string, dto: UpdateInsurerDistrictDto, meta?: any) {
    try {
      const existing = await this.repo.findFirst("insurerDistrict", {
        where: {
          id,
          isDeleted: false,
        },
      });

      if (!existing) {
        this.logger.warn({ action: "UPDATE_DISTRICT_NOT_FOUND", id });
        throw ResponseFactory.notFound(`District with ID ${id} not found`);
      }

      if (dto.gInsurerId) {
        await this.grpcValidator.verify(
          "masters",
          "GetInsurer",
          { id: dto.gInsurerId },
          "insurer master"
        );
      }

      if (dto.gDistrictId) {
        await this.grpcValidator.verify(
          "masters",
          "GetGeneralDistrict",
          { id: dto.gDistrictId },
          "general district"
        );
      }

      if (dto.iStateId) {
        const isInsurerStateExists = await this.prisma.insurerState.findFirst({
          where: {
            id: dto.iStateId,
            isDeleted: false,
          },
        });

        if (!isInsurerStateExists) {
          throw ResponseFactory.notFound(`Insurer state does not exist`);
        }
      }

      const updatedDistrict = await this.repo.update(
        "insurerDistrict",
        { id },
        {
          ...(dto.gInsurerId && { gInsurerId: dto.gInsurerId }),
          ...(dto.gDistrictId && { gDistrictId: dto.gDistrictId }),
          ...(dto.code && { code: dto.code }),
          ...(dto.name && { name: dto.name }),
          ...(dto.iStateId && { iStateId: dto.iStateId }),
          ...(dto.isActive !== undefined && { isActive: dto.isActive }),
          ...(dto.isDeleted !== undefined && { isDeleted: dto.isDeleted }),
          ...(dto.updatedBy && { updatedBy: dto.updatedBy }),
          updatedAt: new Date(),
        }
      );

      this.logger.info(
        {
          action: "UPDATE_DISTRICT_SUCCESS",
          id,
        },
        "District updated successfully"
      );

      await this.auditHelper
        .log({
          entityTypeId: 'insurerDistrict',
          entityId: updatedDistrict.id,
          actionDesc: "UPDATE",
          sourceService: "motor-insurance-svc",
          severity: "INFO",
          fullBeforeData: existing,
          fullAfterData: updatedDistrict,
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

      return await this.enrichDistrictWithNames(updatedDistrict);
    } catch (err: any) {
      await this.auditHelper
        .log({
          entityTypeId: 'insurerDistrict',
          entityId: id,
          actionDesc: "UPDATE",
          sourceService: "motor-insurance-svc",
          severity: "ERROR",
          metadata: { error: err.message, stack: err.stack },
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

      if (err instanceof ResponseFactory) throw err;

      this.logger.error({
        action: "UPDATE_DISTRICT_ERROR",
        id,
        error: err.message,
        stack: err.stack,
      });

      ResponseFactory.internalError(err.message || "Internal server error");
    }
  }

  async deleteDistrict(ids: string[] | string, deletedBy?: string, meta?: any) {
    try {
      const idArray = Array.isArray(ids) ? ids : [ids];
      const validIds = idArray.filter((id) => id && id.trim() !== "");

      if (!validIds.length) {
        throw ResponseFactory.badRequest("No valid IDs provided for deletion");
      }

      const existing = await this.repo.findAll("insurerDistrict", {
        where: { id: { in: validIds }, isDeleted: false },
      });

      if (!existing.length) {
        throw ResponseFactory.notFound(
          "No valid districts found or already deleted"
        );
      }

      await this.prisma.insurerDistrict.updateMany({
        where: { id: { in: validIds } },
        data: {
          isDeleted: true,
          deletedAt: new Date(),
          deletedBy,
        },
      });

      this.logger.info({
        action: "DELETE_DISTRICT_SUCCESS",
        deletedIds: validIds,
        deletedCount: existing.length,
      });

      await this.auditHelper
        .log({
          entityTypeId: 'insurerDistrict',
          entityId: validIds.join(","),
          actionDesc: "DELETE",
          sourceService: "motor-insurance-svc",
          severity: "INFO",
          metadata: { deletedIds: validIds },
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

      return {
        message: "Deleted successfully",
        deletedCount: existing.length,
        deletedIds: validIds,
      };
    } catch (error) {
      this.logger.error({
        action: "DELETE_DISTRICT_ERROR",
        error: error.message,
        stack: error.stack,
      });

      await this.auditHelper
        .log({
          entityTypeId: 'insurerDistrict',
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
