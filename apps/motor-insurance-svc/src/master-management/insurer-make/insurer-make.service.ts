import { Inject, Injectable } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import {
  CreateInsurerMakeDto,
  UpdateInsurerMakeDto,
} from "../model/dtos/insurer-make.dto";
import { AuditPublisher } from "@app/shared/audit-log/audit-publisher";
import type { Logger } from "pino";
import { RepositoryService } from "@app/shared/repositories/prisma.respository";
import { ResponseFactory } from "@app/shared";
import { DynamicGrpcValidationService } from "@app/shared/grpc/validation/dynamic-grpc-validation.service";
import { safe } from "@app/shared/utils/safe-execute";
@Injectable()
export class InsurerMakeService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly repo: RepositoryService,
    private readonly grpcValidator: DynamicGrpcValidationService,
    private readonly auditHelper: AuditPublisher,
    @Inject("LOGGER") private readonly logger: Logger
  ) { }

  private async fetchGrpcNames(gInsurerId: string, mMakeId: string) {
    const [insurer, make] = await Promise.all([
      gInsurerId ? safe(this.grpcValidator.verify(
        "masters",
        "GetInsurer",
        { id: gInsurerId },
        "insurer master",
        { returnData: true }
      )) : null,
      mMakeId ? safe(this.grpcValidator.verify(
        "masters",
        "GetMake",
        { id: mMakeId },
        "vehicle make",
        { returnData: true }
      )) : null,
    ]);

    return {
      gInsurerName: insurer?.companyName || null,
      gVehicleMake: make?.name || null,
    };
  }

  private async enrichMake(item: any) {
    if (!item) return item;
    const grpcData = await this.fetchGrpcNames(item.gInsurerId, item.mMakeId);
    return { ...item, ...grpcData };
  }

  async createMake(dto: CreateInsurerMakeDto, meta?: any) {
    try {
      const existing = await this.repo.findFirst("insurerMake", {
        gInsurerId: dto.gInsurerId,
        mMakeId: dto.mMakeId,
        isDeleted: false,
      });

      if (existing) {
        throw ResponseFactory.conflict(
          "Make already exists for this insurer and make combination"
        );
      }
      const created: any = await this.repo.create("insurerMake", {
        gInsurerId: dto.gInsurerId,
        mMakeId: dto.mMakeId,
        code: dto.code,
        name: dto.name,
        isActive: dto.isActive ?? true,
        createdAt: new Date(),
      });
      this.logger.info(
        {
          action: "CREATE_MAKE_SUCCESS",
          cityId: created.id,
          name: created.name,
        },
        "Make created successfully"
      );

      await this.auditHelper
        .log({
          entityTypeId: 'insurerMake',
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

      return await this.enrichMake(created);
    } catch (error) {
      await this.auditHelper
        .log({
          entityTypeId: 'insurerMake',
          actionDesc: "CREATE",
          sourceService: "motor-insurance-svc",
          severity: "ERROR",
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          metadata: { error: error.message, stack: error.stack },
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: 'DOMAIN',
        })
        .catch((err) => console.error("Audit log failed", err));

      ResponseFactory.error(error.message);

    }
  }

  // 🔸 GET SINGLE
  async getMake(id: string, meta?: any) {
    try {
      const make = await this.repo.findActiveById("insurerMake", id);
      if (!make) ResponseFactory.notFound(`Insurer Make with ID ${id} not found`);
      const enriched = await this.enrichMake(make);

      if (!enriched.gInsurerName || !enriched.gVehicleMake) {
        return ResponseFactory.notFound(`Insurer Make with ID ${id} not found`);
      }
      if (meta?.authorization) {
        await this.auditHelper.log({
          entityTypeId: 'insurerMake',
          entityId: id,
          actionDesc: "VIEW",
          sourceService: "motor-insurance-svc",
          severity: "INFO",
          deltaData: make,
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
          entityTypeId: 'insurerMake',
          entityId: id,
          actionDesc: "VIEW",
          sourceService: "motor-insurance-svc",
          severity: "INFO",
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          metadata: { error: error.message, stack: error.stack },
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: 'DOMAIN',
        })
          .catch((err) => console.error("Audit log failed", err));
      }
    }
  }

  async getByInsurerAndMakeId(gInsurerId: string, makeId: string) {
    try {
      const make = await this.repo.findFirst("insurerMake", { gInsurerId, mMakeId: makeId });

      // Not found check
      if (!make) {
        return ResponseFactory.notFound(
          `Insurer Make not found for gInsurerId: ${gInsurerId}, mMakeId: ${makeId}`
        );
      }

      // Enrich the data
      const enriched = await this.enrichMake(make);

      // Check if essential fields exist
      if (!enriched.gInsurerName || !enriched.gVehicleMake) {
        return ResponseFactory.notFound(
          `Insurer Make data incomplete for gInsurerId: ${gInsurerId}, mMakeId: ${makeId}`
        );
      }

      return enriched;
    } catch (error) {
      // Optionally log the error before throwing
      console.error("Error fetching insurer make:", error);
      throw error;
    }
  }

  async listMakes(filters: {
    page: number;
    limit: number;
    searchTerm?: string;
    sortBy?: string;
    sortOrder?: "asc" | "desc";
    active?: boolean;
    deleted?: boolean;
    dropdown?: boolean;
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
      } = filters;

      const validatedPage = Math.max(1, page || 1);
      const validatedLimit = Math.max(1, limit || 10);
      const skip = (validatedPage - 1) * validatedLimit;

      const where: any = { isDeleted: false };
      if (active === false) {
        where.isActive = false;
      } else {
        where.isActive = true;
      }

      if (searchTerm) {
        where.OR = [
          { name: { contains: searchTerm, mode: "insensitive" } },
          { code: { contains: searchTerm, mode: "insensitive" } },
        ];
      }

      // ========== DROPDOWN MODE ==========
      if (dropdown) {
        const items = await this.repo.findAll("insurerMake", {
          skip: 0,
          take: 50, // Fixed limit for dropdown
          where,
          orderBy: { [sortBy]: sortOrder },
          select: {
            id: true,
            name: true,
            gInsurerId: true,
            mMakeId: true,
          },
        });

        // Validate and filter dropdown items
        const processedItems = (
          await Promise.all(
            items.map(async (item: any) => {
              try {
                const [insurer, make] = await Promise.all([
                  this.grpcValidator.verify(
                    "masters",
                    "GetInsurer",
                    { id: item.gInsurerId },
                    "insurer master",
                    { returnData: true }
                  ).catch(() => null),
                  this.grpcValidator.verify(
                    "masters",
                    "GetMake",
                    { id: item.mMakeId },
                    "vehicle make",
                    { returnData: true }
                  ).catch(() => null),
                ]);

                if (!insurer || !make) {
                  this.logger.debug(
                    {
                      action: "SKIP_MAKE_DROPDOWN",
                      makeId: item.id,
                      hasInsurer: !!insurer,
                      hasMake: !!make,
                    },
                    "Skipping make with missing dependencies in dropdown"
                  );
                  return null;
                }

                return { id: item.id, name: item.name };
              } catch (error: any) {
                this.logger.debug(
                  {
                    action: "SKIP_MAKE_DROPDOWN_ERROR",
                    makeId: item.id,
                    error: error.message,
                  },
                  "Skipping make due to validation error"
                );
                return null;
              }
            })
          )
        ).filter(Boolean);

        return {
          items: processedItems,
          totalItems: processedItems.length,
          totalPages: 0,
          currentPage: 0,
        };
      }

      // ========== NON-DROPDOWN MODE ==========
      // Fetch all items first
      const allItems = await this.repo.findAll("insurerMake", {
        skip: 0,
        take: undefined, // Get all
        where,
        orderBy: { [sortBy]: sortOrder },
      });

      // Enrich and filter ALL items
      const allEnrichedItems = (
        await Promise.all(
          allItems.map(async (item: any) => {
            try {
              const enriched = await this.enrichMake(item);

              // Check if essential related data exists
              if (!enriched.gInsurerName || !enriched.gVehicleMake) {
                this.logger.debug(
                  {
                    action: "SKIP_MAKE_LIST",
                    makeId: item.id,
                    hasInsurerName: !!enriched.gInsurerName,
                    hasVehicleMake: !!enriched.gVehicleMake,
                  },
                  "Skipping make with missing essential data"
                );
                return null;
              }

              return enriched;
            } catch (error: any) {
              this.logger.debug(
                {
                  action: "SKIP_MAKE_LIST_ERROR",
                  makeId: item.id,
                  error: error.message,
                },
                "Skipping make due to enrichment error"
              );
              return null;
            }
          })
        )
      ).filter(Boolean);

      // Apply pagination on filtered items
      const totalItems = allEnrichedItems.length;
      const startIndex = skip;
      const endIndex = skip + validatedLimit;
      const paginatedItems = allEnrichedItems.slice(startIndex, endIndex);

      return {
        items: paginatedItems,
        totalItems,
        totalPages: Math.ceil(totalItems / validatedLimit),
        currentPage: validatedPage,
      };
    } catch (error) {
      this.logger.error(
        {
          action: "LIST_INSURER_MAKE_ERROR",
          error: error.message,
          stack: error.stack,
          filters,

        },
        "Error occurred while listing insurer make"
      );

      throw error;
    }
  }


  async updateMake(id: string, dto: UpdateInsurerMakeDto, meta?: any) {
    try {
      const existing = await this.repo.findUnique("insurerMake", {
        where: { id },
      });
      if (!existing)
        throw ResponseFactory.notFound(`Insurer Make with ID ${id} not found`);

      const updated = await this.prisma.insurerMake.update({
        where: { id },
        data: { ...dto, updatedAt: new Date() },
      });
      await this.auditHelper
        .log({
          entityTypeId: 'insurerMake',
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
      return await this.enrichMake(updated);
    } catch (error) {
      await this.auditHelper
        .log({
          entityTypeId: 'insurerMake',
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
      throw error
    }
  }

  async deleteMake(ids: string[], meta?: any) {
    try {

      if (!ids || !Array.isArray(ids) || ids.length === 0) {
        throw ResponseFactory.badRequest("No IDs provided for deletion");
      }

      const existing: any = await this.repo.findAll("insurerMake", {
        where: { id: { in: ids } },
        select: { id: true },
      });
      const foundIds = existing.map((item) => item.id);

      if (existing.length !== ids.length) {
        const notFound = ids.filter((id) => !foundIds.includes(id));
        throw ResponseFactory.notFound(
          `Insurer Make(s) with ID(s) ${notFound.join(", ")} not found`
        );
      }

      const result = await this.repo.updateMany(
        "insurerMake",
        { id: { in: ids } },
        { isDeleted: true, deletedAt: new Date() }
      );
      await this.auditHelper.log({
        entityTypeId: 'insurerMake',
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
      return { deleted: result.count, ids };
    } catch (error) {
      await this.auditHelper.log({
        entityTypeId: 'insurerMake',
        entityId: Array.isArray(ids) ? ids.join(",") : ids,
        actionDesc: 'DELETE',
        sourceService: 'motor-insurance-svc',
        severity: 'ERROR',
        metadata: { error: error.message, stack: error.stack },
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
        performedByName: meta?.username,
        performedBy: meta?.createdBy,
        eventCategory: 'DOMAIN',
      }).catch(err => this.logger.error({ action: 'AUDIT_LOG_FAILED', error: err.message }));
    }
  }



}
