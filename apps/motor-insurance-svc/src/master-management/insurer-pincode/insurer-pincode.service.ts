import { Inject, Injectable } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import {
  CreateInsurerPincodeDto,
  UpdateInsurerPincodeDto,
} from "./dto/insurer-pincode.dto";
import { buildQueryOptions } from "@app/shared/utils/query-utils";
import { AuditPublisher } from "@app/shared/audit-log/audit-publisher";
import type { Logger } from "pino";
import { RepositoryService } from "@app/shared/repositories/prisma.respository";
import { ResponseFactory } from "@app/shared";
import { DynamicGrpcValidationService } from "@app/shared/grpc/validation/dynamic-grpc-validation.service";

@Injectable()
export class InsurerPincodeService {
  private readonly repo: RepositoryService;

  constructor(
    private readonly prisma: PrismaService,
    private readonly grpcValidator: DynamicGrpcValidationService,
    private readonly auditHelper: AuditPublisher,
    @Inject("LOGGER") private readonly logger: Logger
  ) {
    this.repo = new RepositoryService(prisma);
  }

  private async enrichPincodeWithNames(pincode: any) {
    try {
      const [insurer, generalPincode] = await Promise.all([
        this.grpcValidator
          .verify(
            "masters",
            "GetInsurer",
            { id: pincode.gInsurerId },
            "insurer master",
            { returnData: true }
          )
          .catch(() => null),
        this.grpcValidator
          .verify(
            "masters",
            "GetGeneralPincode",
            { id: pincode.gPincodeId },
            "general pincode",
            { returnData: true }
          )
          .catch(() => null),
      ]);
      return {
        ...pincode,
        gInsurerName: insurer?.companyName || insurer?.insurerName || null,
        gPincode:
          generalPincode?.pincode
      };
    } catch (error) {
      console.error("Error enriching district data:", error);
      return {
        ...pincode,
        gInsurerName: null,
        gPincode: null,
      };
    }
  }

  async createInsurerPincode(dto: CreateInsurerPincodeDto, meta: any) {
    try {
      const gInsurerExists = await this.grpcValidator.verify(
        "masters",
        "GetInsurer",
        { id: dto.gInsurerId },
        "insurer master",
        { returnData: true }
      );

      const gPincodeExists = await this.grpcValidator.verify(
        "masters",
        "GetGeneralPincode",
        { id: dto.gPincodeId },
        "general pin code",
        { returnData: true }
      );

      const createInsurerPincode: any = await this.repo.create(
        "insurerPinCode",
        {
          gInsurerId: dto.gInsurerId,
          gPincodeId: dto.gPincodeId,
          code: dto.code,
          pinCode: dto.pinCode,
          iCityId: dto.iCityId,
          isActive: dto.isActive ?? true,
          isDeleted: dto.isDeleted ?? false,
        }
      );
      await this.auditHelper
        .log({
          entityTypeId: 'insurerPinCode',
          entityId: createInsurerPincode.id,
          actionDesc: "CREATE",
          sourceService: "motor-insurance-svc",
          severity: "INFO",
          deltaData: createInsurerPincode,
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: 'DOMAIN',
        })
        .catch((err) => this.logger.error("Audit log failed", err));
      return {
        ...createInsurerPincode,
        gInsurerName: gInsurerExists?.companyName || null,
        gPincode: gPincodeExists?.pincode || null,
      };
    } catch (error: any) {
      this.logger.error(
        {
          action: "CREATE_INSURER_PINCODE_ERROR",
          error: error.message,
          stack: error.stack,
        },
        "Error while creating pincode"
      );
      await this.auditHelper
        .log({
          entityTypeId: 'insurerPinCode',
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
        .catch((err) => this.logger.error("Audit log failed", err));
      if (error.code === "P2002") {
        throw ResponseFactory.conflict("Duplicate pincode entry.");
      }

      if (error.code === "P2003") {
        throw ResponseFactory.notFound(
          "Referenced entity not found. Check city and insurer references."
        );
      }

      ResponseFactory.internalError(error.message || "Internal server error");
    }
  }

  async getPincode(id: string, meta?: any) {
    try {
      const pincode: any = await this.repo.findActiveById<any>("insurerPinCode",
        id,
        undefined,
        {
          city: true,
        }
      );

      if (!pincode || pincode.isDeleted) {
        return ResponseFactory.notFound(`Pincode with ID ${id} not found`);
      }

      const enriched = await this.enrichPincodeWithNames(pincode);

      if (pincode.gInsurerId && !enriched.gInsurerName) {
        return ResponseFactory.notFound(`Pincode with ID ${id} not found`);

      }

      if (pincode.gPincodeId && !enriched.gPincode) {
        return ResponseFactory.notFound(`Pincode with ID ${id} not found`);

      }

      if (
        pincode.iCityId &&
        (
          !pincode.city ||
          pincode.city.isDeleted
        )
      ) {
        return ResponseFactory.notFound(`Pincode with ID ${id} not found`);
      }
      this.logger.info(
        { action: "GET_PINCODE_SUCCESS", pincodeId: id },
        "Fetched pincode successfully"
      );
      if (meta?.authorization) {
        await this.auditHelper.log({
          entityTypeId: 'insurerPinCode',
          entityId: id,
          actionDesc: "VIEW",
          sourceService: "motor-insurance-svc",
          severity: "INFO",
          deltaData: pincode,
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: 'DOMAIN',
        })
          .catch((err) => console.error("Audit log failed", err));
      } return await this.enrichPincodeWithNames(pincode);
    } catch (error) {
      this.logger.error(
        { action: "GET_PINCODE_ERROR", pincodeId: id, error: error.message },
        "Error fetching pincode details"
      );
      if (meta?.authorization) {
        await this.auditHelper.log({
          entityTypeId: 'insurerPinCode',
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
      throw error;
    }
  }

  async listPincode(
    page: number = 1,
    limit: number = 10,
    filters: Record<string, any> = {},
    sortBy: string = "code",
    sortOrder: "asc" | "desc" = "asc",
    searchTerm?: string,
    dropdown = false
  ) {
    try {
      const parsedPage = Number(page);
      const parsedLimit = Number(limit);

      const enhancedFilters = {
        ...filters,
        city: { isDeleted: false },
      };

      const { where, orderBy, take, skip } = buildQueryOptions({
        entityName: "insurerPinCode",
        filters: enhancedFilters,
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

      const [items, total] = await Promise.all([
        this.repo.findAll("insurerPinCode", {
          where: finalWhere,
          orderBy,
          take: dropdown ? undefined : take,
          skip: dropdown ? 0 : skip,
          select: dropdown ? {
            id: true,
            code: true,
            iCityId: true,
            gInsurerId: true,
            gPincodeId: true,
          } : undefined,
          include: dropdown ? undefined : {
            city: true,
          },
        }),
        this.repo.count("insurerPinCode", finalWhere),
      ]);

      const enrichedItems = await Promise.all(
        items.map((item) => this.enrichPincodeWithNames(item))
      );

      const validItems = enrichedItems.filter((item) =>
        item.gInsurerName && item.gPincode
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
          action: "LIST_INSURER_PINCODE_ERROR",
          error: error.message,
          stack: error.stack,
          filters,
          page,
          limit,
        },
        "Error occurred while listing insurer pincode"
      );

      throw error;
    }
  }

  async updatePincode(id: string, dto: UpdateInsurerPincodeDto, meta?: any) {
    try {
      if (dto.gInsurerId) {
        await this.grpcValidator.verify(
          "masters",
          "GetInsurer",
          { id: dto.gInsurerId },
          "insurer master"
        );
      }
      if (dto.gPincodeId) {
        await this.grpcValidator.verify(
          "masters",
          "GetGeneralPincode",
          { id: dto.gPincodeId },
          "general pin code"
        );
      }
      const existing: any = await this.repo.findUnique("insurerPinCode", {
        where: { id },
      });

      if (!existing || existing.isDeleted) {
        throw ResponseFactory.notFound(`Pincode with ID ${id} not found`);
      }

      if (dto.pinCode && dto.pinCode !== existing.pinCode) {
        const duplicate = await this.repo.findFirst("insurerPinCode", {
          where: { pinCode: dto.pinCode, isDeleted: false, NOT: { id } },
        });
        if (duplicate) {
          throw ResponseFactory.conflict(
            `Pincode "${dto.pinCode}" already exists`
          );
        }
      }
      const updateInsurerPincode = await this.repo.update(
        "insurerPinCode",
        { id },
        dto
      );
      this.logger.info(
        { action: "UPDATE_PINCODE_SUCCESS", pincodeId: id },
        "Pincode updated successfully"
      );
      await this.auditHelper
        .log({
          entityTypeId: 'insurerPinCode',
          entityId: id,
          actionDesc: "UPDATE",
          sourceService: "motor-insurance-svc",
          severity: "INFO",
          fullBeforeData: existing,
          fullAfterData: updateInsurerPincode,
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: 'DOMAIN',
        })
        .catch((err) => console.error("Audit log failed", err));
      return await this.enrichPincodeWithNames(updateInsurerPincode);
    } catch (error) {
      this.logger.error({
        action: "UPDATE_PINCODE_ERROR",
        error: error.message,
        pincodeId: id,
      });
      await this.auditHelper
        .log({
          entityTypeId: 'insurerPinCode',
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
        .catch((err) => console.error("Audit log failed", err));

      throw error;
    }
  }

  async deletePincode(ids: string[] | string, meta?: any) {
    try {
      const idArray = Array.isArray(ids) ? ids : [ids];

      const existing: any = await this.repo.findAll("insurerPinCode", {
        where: { id: { in: idArray }, isDeleted: false },
      });

      const foundIds = existing.map((x) => x.id);
      const notFoundIds = idArray.filter((id) => !foundIds.includes(id));

      if (notFoundIds.length > 0) {
        throw ResponseFactory.notFound(
          `Pincode with IDs ${notFoundIds.join(", ")} not found or already deleted`
        );
      }

      await this.repo.updateMany(
        "insurerPinCode",
        { id: { in: idArray } },
        { isDeleted: true, isActive: false }
      );
      await this.auditHelper
        .log({
          entityTypeId: 'insurerPinCode',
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
        .catch((err) => console.error("Audit log failed", err));

    } catch (error) {
      this.logger.error({
        action: "DELETE_PINCODE_ERROR",
        error: error.message,
        ids,
      });
      await this.auditHelper
        .log({
          entityTypeId: 'insurerPinCode',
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
