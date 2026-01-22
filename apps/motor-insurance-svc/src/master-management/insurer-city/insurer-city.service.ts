import { Inject, Injectable } from "@nestjs/common";
import {
  CreateInsurerCityDto,
  UpdateInsurerCityDto,
} from "./dto/insurer-city.dto";
import { AuditPublisher } from "@app/shared/audit-log/audit-publisher";
import type { Logger } from "pino";
import { RepositoryService } from "@app/shared/repositories/prisma.respository";
import { CityValue } from "../interface/insurer-city.interface";
import { ResponseFactory } from "@app/shared";
import { PrismaService } from "../../prisma/prisma.service";
import { DynamicGrpcValidationService } from "@app/shared/grpc/validation/dynamic-grpc-validation.service";
@Injectable()
export class InsurerCityService {
  private readonly repo: RepositoryService;

  constructor(
    prisma: PrismaService,
    private readonly grpcValidator: DynamicGrpcValidationService,
    private readonly auditHelper: AuditPublisher,
    @Inject("LOGGER") private readonly logger: Logger
  ) {
    this.repo = new RepositoryService(prisma);
  }

  private async enrichInsurerCityWithNames(city: any) {
    try {
      const [insurer, generalCity] = await Promise.all([
        this.grpcValidator
          .verify(
            "masters",
            "GetInsurer",
            { id: city.gInsurerId },
            "insurer master",
            { returnData: true }
          )
          .catch(() => null),

        this.grpcValidator
          .verify(
            "masters",
            "GetGeneralCity",
            { id: city.gCityId },
            "general city",
            { returnData: true }
          )
          .catch(() => null),
      ]);

      return {
        ...city,
        gInsurerName: insurer?.companyName || null,
        gCityName: generalCity?.name || null,
      };
    } catch (error) {
      return {
        ...city,
        gInsurerName: null,
        gCityName: null,
      };
    }
  }


  async createCity(dto: CreateInsurerCityDto, meta?: any) {
    try {
      const GInsurerExists = await this.grpcValidator.verify(
        "masters",
        "GetInsurer",
        { id: dto.gInsurerId },
        "insurer master",
        { returnData: true }
      );

      const gCityExists = await this.grpcValidator.verify(
        "masters",
        "GetGeneralCity",
        { id: dto.gCityId },
        "general city",
        { returnData: true }
      );

      const isInsurerDistrictIdExists = await this.repo.findOne(
        "insurerDistrict",
        { id: dto.iDistrictId, isDeleted: false }
      );

      if (!isInsurerDistrictIdExists) {
        ResponseFactory.notFound(`insurer district do not exists`);
      }

      const created = await this.repo.create<CityValue, Partial<CityValue>>(
        "insurerCity",
        {
          gInsurerId: dto.gInsurerId,
          gCityId: dto.gCityId,
          code: dto.code,
          name: dto.name,
          iDistrictId: dto.iDistrictId,
          isActive: dto.isActive ?? true,
          createdBy: meta?.createdBy,
        }
      );
      await this.auditHelper
        .log({
          entityTypeId: 'insurerCity',
          entityId: created.id,
          actionDesc: "CREATE",
          sourceService: "motor-insurance-svc",
          severity: "INFO",
          deltaData: created,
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
        ...created,
        gInsurerName: GInsurerExists?.companyName || null,
        gCityName: gCityExists?.name || null,
      };
    } catch (error: any) {
      this.logger.error(
        { action: "CREATE_CITY_ERROR", error: error.message },
        "Error occurred while creating city"
      );
      await this.auditHelper
        .log({
          entityTypeId: 'insurerCity',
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

      if (error.code === "P2002") {
        throw ResponseFactory.badRequest(
          "City with this code or name already exists"
        );
      }

      if (error.code === "P2003") {
        throw ResponseFactory.notFound(
          `Referenced entity not found: ${error.meta?.field_name || "unknown field"}`
        );
      }

      throw ResponseFactory.internalError(
        error.message || "Internal server error"
      );
    }
  }

  async getCity(id: string, meta?: any) {
    try {
      const city = await this.repo.findActiveById<any>("insurerCity", id, undefined, {
        district: {
          include: {
            state: {
              include: {
                country: true,
              },
            },
          },
        },
      });


      if (!city || city.isDeleted) {
        this.logger.warn(
          { action: "GET_INSURER_CITY_NOT_FOUND", cityId: id },
          `City with ID ${id} not found`
        );

        return ResponseFactory.notFound(`City with ID ${id} not found`);
      }
      const enriched = await this.enrichInsurerCityWithNames(city);

      if (city.gInsurerId && !enriched.gInsurerName) {
        return ResponseFactory.notFound(`City with ID ${id} not found`);

      }

      if (city.gCityId && !enriched.gCityName) {
        return ResponseFactory.notFound(`City with ID ${id} not found`);

      }

      if (
        city.iDistrictId &&
        (
          !city.district ||
          city.district.isDeleted
        )
      ) {
        return ResponseFactory.notFound(`City with ID ${id} not found`);
      }
      this.logger.info(
        { action: "GET_INSURER_CITY_SUCCESS", cityId: id },
        `Fetched insurer city details successfully`
      );
      if (meta?.authorization) {
        await this.auditHelper.log({
          entityTypeId: 'insurerCity',
          entityId: id,
          actionDesc: "VIEW",
          sourceService: "motor-insurance-svc",
          severity: "INFO",
          deltaData: city,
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
      return await this.enrichInsurerCityWithNames(city);
    } catch (error) {
      this.logger.error(
        { action: "GET_CITY_ERROR", error: error.message, cityId: id },
        "Error occurred while fetching city details"
      );
      if (meta?.authorization) {
        await this.auditHelper.log({
          entityTypeId: 'insurerCity',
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

  async listCity(
    page = 1,
    limit = 10,
    filters: {
      gInsurerId?: string;
      iDistrictId?: string;
      isActive?: boolean;
    } = {},
    sortBy = "createdAt",
    sortOrder: "asc" | "desc" = "desc",
    searchTerm?: string,
    dropdown = false
  ) {
    try {
      const skip = dropdown ? undefined : (page - 1) * limit;
      const where: any = {
        isDeleted: false,
        ...(filters.gInsurerId && { gInsurerId: filters.gInsurerId }),
        ...(filters.iDistrictId && { iDistrictId: filters.iDistrictId }),
        ...(filters.isActive !== undefined && { isActive: filters.isActive }),
        ...(searchTerm && {
          OR: [
            { name: { contains: searchTerm, mode: "insensitive" } },
            { code: { contains: searchTerm, mode: "insensitive" } },
          ],
        }),
      };

      const include = {
        district: {
          select: {
            id: true,
            name: true,
            state: {
              select: {
                id: true,
                name: true,
                country: { select: { id: true, name: true } },
              },
            },
          },
        },
      };

      const [items, totalItems] = await Promise.all([
        this.repo.findAll("insurerCity", {
          where,
          include,
          skip,
          take: dropdown ? undefined : limit,
          orderBy: { [sortBy]: sortOrder },
        }),
        dropdown ? Promise.resolve(0) : this.repo.count("insurerCity", where),
      ]);

      const enriched = await Promise.all(
        items.map((item) => this.enrichInsurerCityWithNames(item))
      );

      const validItems = enriched.filter(
        (i) => i.gInsurerName && i.gCityName
      );

      const responseItems = validItems.map((item) =>
        dropdown
          ? {
            id: item.id,
            name: item.name,
            code: item.code,
            gInsurerName: item.gInsurerName,
            gCityName: item.gCityName,
          }
          : item
      );

      return dropdown
        ? {
          items: responseItems,
          totalItems: responseItems.length,
          currentPage: 1,
          totalPages: 1,
        }
        : {
          items: responseItems,
          totalItems: responseItems.length,
          currentPage: page,
          totalPages: Math.ceil(totalItems / limit),
        };
    } catch (error) {
      this.logger.error(
        {
          action: "LIST_INSURER_CITY_ERROR",
          error: error.message,
          stack: error.stack,
          filters,
          page,
          limit,
        },
        "Error occurred while listing insurer city"
      );

      throw error;
    }
  }


  async updateCity(id: string, dto: UpdateInsurerCityDto, meta?: any) {
    try {
      const existing = await this.repo.findUnique<CityValue>("insurerCity", {
        where: { id },
      });
      if (!existing || existing.isDeleted) {
        throw ResponseFactory.notFound(`City with ID ${id} not found`);
      }

      if (dto.name && dto.name !== existing.name) {
        const duplicate = await this.repo.findFirst("insurerCity", {
          where: {
            name: dto.name,
            iDistrictId: dto.iDistrictId ?? existing.iDistrictId,
            gInsurerId: dto.gInsurerId ?? existing.gInsurerId,
            isDeleted: false,
            NOT: { id },
          },
        });

        if (duplicate) {
          this.logger.warn({
            action: "UPDATE_CITY_DUPLICATE",
            name: existing.id,
          });
          throw ResponseFactory.conflict(
            `City "${dto.name}" already exists in this district`
          );
        }
      }

      const updated = await this.repo.update<CityValue, Partial<CityValue>>(
        "insurerCity",
        { id },
        { ...dto, updatedBy: meta?.createdBy }
      );

      this.logger.info(
        { action: "UPDATE_CITY_SUCCESS", id },
        `City updated successfully`
      );

      await this.auditHelper
        .log({
          entityTypeId: 'insurerCity',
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
        .catch((err) => console.error("Audit log failed", err));
      return await this.enrichInsurerCityWithNames(updated);
    } catch (error) {
      this.logger.error(
        {
          action: "UPDATE_CITY_ERROR",
          id,
          error: error.message,
          stack: error.stack,
        },
        "Error occurred while updating city"
      );

      await this.auditHelper
        .log({
          entityTypeId: 'insurerCity',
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

  async deleteCity(ids: string[] | string, meta?: any) {
    try {
      const idArray = Array.isArray(ids) ? ids : [ids];

      const existing = await this.repo.findAll<CityValue>("insurerCity", {
        where: { id: { in: idArray }, isDeleted: false },
      });

      const foundIds = existing.map((c) => c.id);
      const notFound = idArray.filter((id) => !foundIds.includes(id));

      if (notFound.length > 0) {
        throw ResponseFactory.notFound(
          `City IDs not found or already deleted: ${notFound.join(", ")}`
        );
      }

      await this.repo.updateMany(
        "insurerCity",
        { id: { in: idArray } },
        { isDeleted: true }
      );
      await this.auditHelper.log({
        entityTypeId: 'insurerCity',
        entityId: foundIds.join(','),
        actionDesc: 'DELETE',
        sourceService: 'motor-insurance-svc',
        severity: 'INFO',
        deltaData: { deletedIds: foundIds },
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
        performedByName: meta?.username,
        performedBy: meta?.createdBy,
        eventCategory: 'DOMAIN',
      }).catch(err => this.logger.error({ action: 'AUDIT_LOG_FAILED', error: err.message }));

    } catch (error) {
      this.logger.error({ error, ids }, "Error while deleting cities");
      await this.auditHelper
        .log({
          entityTypeId: 'insurerCity',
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
