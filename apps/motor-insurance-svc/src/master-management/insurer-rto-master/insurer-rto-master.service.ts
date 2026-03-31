import { Inject, Injectable } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import {
  CreateInsurerRtoDto,
  UpdateInsurerRtoDto,
} from "./dto/insurer-rto-master.dto";
import { RepositoryService } from "@app/shared/repositories/prisma.respository";
import { ResponseFactory } from "@app/shared";
import { DynamicGrpcValidationService } from "@app/shared/grpc/validation/dynamic-grpc-validation.service";
import { safe } from "@app/shared/utils/safe-execute";
import { AuditPublisher } from "@app/shared/audit-log/audit-publisher";
import type { Logger } from "pino";

@Injectable()
export class InsurerRtoMasterService {

  constructor(
    private readonly grpcValidator: DynamicGrpcValidationService,
    private readonly auditHelper: AuditPublisher,
    private readonly repo: RepositoryService,

    @Inject("LOGGER") private readonly logger: Logger
  ) { }



  private async fetchExternalNames(gInsurerId: string, mRtoId: string) {
  const [insurer, rto] = await Promise.all([
    safe(this.grpcValidator.verify(
      "masters",
      "GetInsurer",
      { id: gInsurerId },
      "insurer master",
      { returnData: true }
    )),
    safe(this.grpcValidator.verify(
      "masters",
      "GetRTO",
      { id: mRtoId },
      "motor rto",
      { returnData: true }
    )),
  ]);
  return {
    gInsurerName: insurer?.companyName || null,
    gRtoName: rto?.name || null,

    iDistrictName: rto?.city?.district?.name || null,
    iStateName: rto?.city?.district?.state?.name || null,

  };
}

 private async fetchInternalNames(
  iRtoRegionId: string,
  iRtoZoneId: string,
  iCityId: string
) {
  const [region, zone, city]: any = await Promise.all([
    iRtoRegionId
      ? safe(this.repo.findUnique("insurerKeyValueStore", {
          where: { id: iRtoRegionId, isDeleted: false },
          select: { keyName: true },
        }))
      : null,
    iRtoZoneId
      ? safe(this.repo.findUnique("insurerKeyValueStore", {
          where: { id: iRtoZoneId, isDeleted: false },
          select: { keyName: true },
        }))
      : null,
    iCityId
      ? safe(this.repo.findUnique("insurerCity", {
          where: { id: iCityId, isDeleted: false },
          select: {
            name: true,
            code: true,
            district: {           // ← traverse to district
              select: {
                name: true,
                code: true,
                state: {          // ← traverse to state
                  select: {
                    name: true,
                    code: true,
                    stateCode: true,
                  },
                },
              },
            },
          },
        }))
      : null,
  ]);
  return {
    iRtoRegionName: region?.keyName || null,
    iRtoZoneName: zone?.keyName || null,
    iCityName: city?.name || null,
    iCityCode: city?.code || null,
    iDistrictName: city?.district?.name || null,
    iDistrictCode: city?.district?.code || null,
    iStateName: city?.district?.state?.name || null,
    iStateCode: city?.district?.state?.stateCode || null,
  };
}

  private async enrichRto(item: any) {
    try {
      const [external, internal] = await Promise.all([
        this.fetchExternalNames(item.gInsurerId, item.mRtoId),
        this.fetchInternalNames(item.iRtoRegionId, item.iRtoZoneId, item.iCityId),
      ]);
      return { ...item, ...external, ...internal };
    } catch (error) {
      console.error(`Error enriching RTO ${item.id}:`, error.message);
      return null;
    }
  }

  private async validateForeignKeys(
    dto: CreateInsurerRtoDto | UpdateInsurerRtoDto
  ) {
    const validations: Promise<any>[] = [];

    if ("gInsurerId" in dto && dto.gInsurerId) {
      validations.push(
        this.grpcValidator.verify(
          "masters",
          "GetInsurer",
          { id: dto.gInsurerId },
          "insurer master"
        )
      );
    }
    if ("mRtoId" in dto && dto.mRtoId) {
      validations.push(
        this.grpcValidator.verify(
          "masters",
          "GetRTO",
          { id: dto.mRtoId },
          "motor rto"
        )
      );
    }

    if (dto.iRtoRegionId) {
      validations.push(
        this.repo
          .findUnique("insurerKeyValueStore", {
            where: { id: dto.iRtoRegionId, isDeleted: false },
          })
          .then((result) => {
            if (!result)
              throw ResponseFactory.notFound(
                `RTO Region ${dto.iRtoRegionId} not found`
              );
          })
      );
    }
    if (dto.iRtoZoneId) {
      validations.push(
        this.repo
          .findUnique("insurerKeyValueStore", {
            where: { id: dto.iRtoZoneId, isDeleted: false },
          })
          .then((result) => {
            if (!result)
              throw ResponseFactory.notFound(
                `RTO Zone ${dto.iRtoZoneId} not found`
              );
          })
      );
    }
    if (dto.iCityId) {
      validations.push(
        this.repo
          .findUnique("insurerCity", {
            where: { id: dto.iCityId, isDeleted: false },
          })
          .then((result) => {
            if (!result)
              throw ResponseFactory.notFound(`City ${dto.iCityId} not found`);
          })
      );
    }

    await Promise.all(validations);
  }


  async createRto(dto: CreateInsurerRtoDto, meta?: any) {
    try {
      await this.validateForeignKeys(dto);

      const existing = await this.repo.findFirst("insurerRto", {
        rtoCode: dto.rtoCode, iCityId: dto.iCityId, isDeleted: false,
      });

      if (existing) {
        throw ResponseFactory.conflict(
          `RTO with code "${dto.rtoCode}" already exists in this city`
        );
      }

      const created = await this.repo.create("insurerRto", {
        ...dto,
        isActive: dto.isActive ?? true,
        createdBy: meta?.createdBy,
        createdAt: dto.createdAt ?? new Date(),
        updatedAt: dto.updatedAt ?? new Date(),
      }) as any;
      await this.auditHelper
        .log({
          entityTypeId: 'insurerRto',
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

      return await this.enrichRto(created);
    } catch (error) {
      await this.auditHelper
        .log({
          entityTypeId: 'insurerRto',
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

  async getRto(id: string, meta?: any) {
    try {
      const rto = await this.repo.findActiveById("insurerRto",
        id
      );
      if (!rto) {
        throw ResponseFactory.notFound(`RTO with ID ${id} not found`);
      }
      const enriched = await this.enrichRto(rto);
      if (!enriched) {
        throw ResponseFactory.notFound(`RTO with ID ${id} not found - Enrichment failed`);
      }
      if (!enriched.gInsurerName || !enriched.gRtoName ||
        !enriched.iRtoRegionName || !enriched.iRtoZoneName) {
        throw ResponseFactory.notFound(
          `RTO with ID ${id} not found - Missing related data`
        );
      }
      if (meta?.authorization) {
        await this.auditHelper.log({
          entityTypeId: 'insurerRto',
          entityId: id,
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
          entityTypeId: 'insurerRto',
          entityId: id,
          actionDesc: "VIEW",
          sourceService: "motor-insurance-svc",
          severity: "INFO",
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
      } throw error

    }
  }

 async getByInsurerAndRto(
  gInsurerId: string,
  rtoId: string
) {
  console.log(gInsurerId,rtoId,"rtoIdrtoId")
  const rto = await this.repo.findFirst("insurerRto", {
      gInsurerId,
      mRtoId:rtoId,
      isDeleted: false,
   
  });

  if (!rto) {
    throw ResponseFactory.notFound(
      `RTO not found for insurer ${gInsurerId} and RTO ${rtoId}`
    );
  }

  let result= await this.enrichRto(rto);
  console.log(result,"resulttt")
    return result
  
}
  async listRto(filters: any) {
    try {
      const {
        page = 1,
        limit = 10,
        sortBy = "createdAt",
        sortOrder = "desc",
        searchTerm,
        iCityId,
        iRtoRegionId,
        iRtoZoneId,
        isActive,
        dropdown = false,
        gInsurerId,
        mRtoId,
      } = filters;

      const skip = dropdown ? undefined : (page - 1) * limit;
      const take = dropdown ? undefined : limit;

      const allowedSortFields = ["rtoName", "rtoCode", "createdAt", "updatedAt"];
      const orderField = allowedSortFields.includes(sortBy) ? sortBy : "createdAt";
      const orderDirection = sortOrder === "asc" ? "asc" : "desc";

      const where: any = { isDeleted: false };
      if (isActive !== undefined) where.isActive = isActive;
      if (iCityId) where.iCityId = iCityId;
      if (iRtoRegionId) where.iRtoRegionId = iRtoRegionId;
      if (iRtoZoneId) where.iRtoZoneId = iRtoZoneId;
      if (gInsurerId) where.gInsurerId = gInsurerId;
      if (mRtoId) where.mRtoId = mRtoId;

      if (searchTerm) {
        where.OR = [
          { rtoName: { contains: searchTerm, mode: "insensitive" } },
          { rtoCode: { contains: searchTerm, mode: "insensitive" } },
        ];
      }

      const selectFields = dropdown
        ? {
          id: true,
          rtoName: true,
          rtoCode: true,
          gInsurerId: true,
          mRtoId: true,
          iRtoRegionId: true,
          iRtoZoneId: true,
          iCityId: true,
        }
        : {
          id: true,
          gInsurerId: true,
          mRtoId: true,
          iRtoRegionId: true,
          iRtoZoneId: true,
          iCityId: true,
          rtoName: true,
          rtoCode: true,
          isActive: true,
          isDeleted: true,
          createdBy: true,
          updatedBy: true,
          createdAt: true,
          updatedAt: true,
        };

      const [items, totalItems] = await Promise.all([
        this.repo.findAll("insurerRto", {
          skip,
          take,
          where,
          orderBy: { [sortBy]: sortOrder },
          select: selectFields,
        }),
        dropdown ? Promise.resolve(0) : this.repo.count("insurerRto", where),
      ]);

      const enrichedItems = await Promise.all(
        (items as any[]).map(async (item: any) => {
          const enriched = await this.enrichRto(item);
          if (!enriched || !enriched.gInsurerName || !enriched.gRtoName ||
            !enriched.iRtoRegionName || !enriched.iRtoZoneName) {
            return null;
          }
          return enriched;
        })
      );

      const validItems = enrichedItems.filter(Boolean);

      if (dropdown) {
        const dropdownItems = validItems.map(item => ({
          id: item.id,
          rtoName: item.rtoName,
          rtoCode: item.rtoCode,
          gInsurerName: item.gInsurerName,
          gRtoName: item.gRtoName,
          iRtoRegionName: item.iRtoRegionName,
          iRtoZoneName: item.iRtoZoneName,
        }));

        return {
          items: dropdownItems,
          totalItems: validItems.length,
          currentPage: 1,
          limit: validItems.length,
          totalPages: 1,
        };
      }

      return {
        items: validItems,
        totalItems: validItems.length,
        totalPages: Math.ceil((totalItems as number) / limit),
        currentPage: page,
        limit,
      };
    } catch (error) {
      this.logger.error(
        {
          action: "LIST_INSURER_RTO_ERROR",
          error: error.message,
          stack: error.stack,

        },
        "Error occurred while listing insurerrto"
      );

      throw error;
    }
  }


  async updateRto(id: string, dto: UpdateInsurerRtoDto, meta?: any) {
    try {
      const existing: any = await this.repo.findUnique("insurerRto", {
        where: { id, isDeleted: false },
      });
      if (!existing) {
        throw ResponseFactory.notFound(`RTO with ID ${id} not found`);
      }

      await this.validateForeignKeys(dto);

      if (dto.rtoCode && dto.rtoCode !== existing.rtoCode) {
        const duplicate = await this.repo.findFirst("insurerRto", {
          where: {
            rtoCode: dto.rtoCode,
            iCityId: dto.iCityId || existing.iCityId,
            isDeleted: false,
            id: { not: id },
          },
        });

        if (duplicate) {
          throw ResponseFactory.conflict(
            `RTO with code "${dto.rtoCode}" already exists in this city`
          );
        }
      }

      const updated = await this.repo.update(
        "insurerRto",
        { id },
        { ...dto, updatedAt: new Date() }
      );
      await this.auditHelper
        .log({
          entityTypeId: 'insurerRto',
          entityId: id,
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
      return await this.enrichRto(updated);
    } catch (error) {
      await this.auditHelper
        .log({
          entityTypeId: 'insurerRto',
          entityId: id,
          actionDesc: "UPDATE",
          sourceService: "motor-insurance-svc",
          severity: "INFO",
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

  async deleteRtos(ids: string[], meta?: any) {
    try {
      if (!ids?.length) {
        throw ResponseFactory.badRequest("No IDs provided for deletion");
      }

      const existingRtos = await this.repo.findAll("insurerRto", {
        where: { id: { in: ids }, isDeleted: false },
        select: { id: true },
      });
      const foundIds = existingRtos.map((r: any) => r.id);

      if (existingRtos.length !== ids.length) {
        const missingIds = ids.filter((id) => !foundIds.includes(id));
        throw ResponseFactory.notFound(
          `RTOs not found: ${missingIds.join(", ")}`
        );
      }

      const result = await this.repo.updateMany(
        "insurerRto",
        { id: { in: ids } },
        { isDeleted: true, deletedBy: meta?.createdBy, deletedAt: new Date() }
      );
      await this.auditHelper
        .log({
          entityTypeId: 'insurerRto',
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
      return { count: result.count };
    } catch (error) {
      await this.auditHelper
        .log({
          entityTypeId: 'insurerRto',
          entityId: Array.isArray(ids) ? ids.join(",") : ids,
          actionDesc: "DELETE",
          sourceService: "motor-insurance-svc",
          severity: "INFO",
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
