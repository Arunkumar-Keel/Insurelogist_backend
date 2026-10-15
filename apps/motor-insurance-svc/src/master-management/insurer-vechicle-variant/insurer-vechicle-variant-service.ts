import { Inject, Injectable } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import {
  CreateInsurerVariantDto,
  UpdateInsurerVariantDto,
} from "../model/dtos/insurer-vehicle-variant.dto";
import { RepositoryService } from "@app/shared/repositories/prisma.respository";
import { ResponseFactory } from "@app/shared";
import { DynamicGrpcValidationService } from "@app/shared/grpc/validation/dynamic-grpc-validation.service";
import { safe } from "@app/shared/utils/safe-execute";
import { AuditPublisher } from "@app/shared/audit-log/audit-publisher";
import type { Logger } from "pino";

@Injectable()
export class InsurerVariantService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly grpcValidator: DynamicGrpcValidationService,
    private readonly auditHelper: AuditPublisher,
    private readonly repo: RepositoryService,

    @Inject("LOGGER") private readonly logger: Logger
  ) { }

  async createVariant(dto: CreateInsurerVariantDto, meta?: any) {
    try {
      const [
        model,
        fuelType,
        bodyType,
        bodyStyle,
        insurer,
        masterVariant,
      ]: any[] = await Promise.all([
        this.repo.findUnique("insurerModel", {
          where: { id: dto.iModelId, isDeleted: false },
          select: { id: true, name: true },
        }),
        this.repo.findUnique("insurerKeyValueStore", {
          where: { id: dto.iFuelTypeId, isDeleted: false },
          select: { id: true, keyName: true },
        }),
        dto.iBodyTypeId
          ? this.repo.findUnique("insurerBodyType", {
            where: { id: dto.iBodyTypeId, isDeleted: false },
            select: { id: true, name: true },
          })
          : Promise.resolve(null),
        dto.iBodyStyleId
          ? this.repo.findUnique("insurerBodyStyle", {
            where: { id: dto.iBodyStyleId, isDeleted: false },
            select: { id: true, name: true },
          })
          : Promise.resolve(null),
        this.grpcValidator.verify(
          "masters",
          "GetInsurer",
          { id: dto.gInsurerId },
          "insurer master",
          { returnData: true }
        ),
        this.grpcValidator.verify(
          "masters",
          "GetVariant",
          { id: dto.mVariantId },
          "motor variant",
          { returnData: true }
        ),
      ]);

      if (!model)
        throw ResponseFactory.notFound(
          `Insurer Model with ID ${dto.iModelId} not found`
        );
      if (!fuelType)
        throw ResponseFactory.notFound(
          `Fuel Type with ID ${dto.iFuelTypeId} not found`
        );
      if (dto.iBodyTypeId && !bodyType)
        throw ResponseFactory.notFound(
          `Body Type with ID ${dto.iBodyTypeId} not found`
        );
      if (dto.iBodyStyleId && !bodyStyle)
        throw ResponseFactory.notFound(
          `Body Style with ID ${dto.iBodyStyleId} not found`
        );

      const create: any = await this.repo.create("insurerVariant", {
        gInsurerId: dto.gInsurerId,
        mVariantId: dto.mVariantId,
        code: dto.code,
        name: dto.name,
        iModelId: dto.iModelId,
        iFuelTypeId: dto.iFuelTypeId,
        iBodyTypeId: dto.iBodyTypeId,
        iBodyStyleId: dto.iBodyStyleId,
        engineCapacity: dto.engineCapacity,
        seatCapacity: dto.seatCapacity,
        carryingCapacity: dto.carryingCapacity,
        wheels: dto.wheels,
        launchYear: dto.launchYear,
        isActive: dto.isActive ?? true,
        createdBy: meta?.createdBy,
      });
      await this.auditHelper
        .log({
          entityTypeId: 'insurerVariant',
          entityId: create.id,
          actionDesc: "CREATE",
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
        iModelName: model.name,
        iFuelTypeName: fuelType.keyName,
        iBodyTypeName: bodyType?.name || null,
        iBodyStyleName: bodyStyle?.name || null,
        gInsurerName: insurer?.companyName || null,
        mVariantName: masterVariant?.name || null,
      };
    } catch (error) {
      await this.auditHelper
        .log({
          entityTypeId: 'insurerVariant',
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

  async getVariant(id: string, meta?: any) {
    try {
      const variant: any = await this.repo.findActiveById("insurerVariant", id, undefined, {
        model: { select: { name: true, isDeleted: true } },
        fuelType: { select: { keyName: true, isDeleted: true } },
        bodyType: { select: { name: true, isDeleted: true } },
        bodyStyle: { select: { name: true, isDeleted: true } },
      });
      if (!variant)
        throw ResponseFactory.notFound(`Variant with ID ${id} not found`);

      const [insurer, masterVariant] = await Promise.all([
        variant.gInsurerId ? safe(this.grpcValidator.verify(
          "masters",
          "GetInsurer",
          { id: variant.gInsurerId },
          "insurer master",
          { returnData: true }
        )) : null,
        variant.mVariantId ? safe(this.grpcValidator.verify(
          "masters",
          "GetVariant",
          { id: variant.mVariantId },
          "motor variant",
          { returnData: true }
        )) : null,
      ]);

      // Validate essential related data exists
      if (!insurer?.companyName || !masterVariant?.name) {
        return ResponseFactory.notFound(`Variant with ID ${id} not found`);
      }
      if (variant.model && variant.model.isDeleted) {
        return ResponseFactory.notFound(`Variant with ID ${id} not found - Model is deleted`);
      }

      if (variant.fuelType && variant.fuelType.isDeleted) {
        return ResponseFactory.notFound(`Variant with ID ${id} not found - Fuel Type is deleted`);
      }

      if (variant.bodyType && variant.bodyType.isDeleted) {
        return ResponseFactory.notFound(`Variant with ID ${id} not found - Body Type is deleted`);
      }

      if (variant.bodyStyle && variant.bodyStyle.isDeleted) {
        return ResponseFactory.notFound(`Variant with ID ${id} not found - Body Style is deleted`);
      }
      if (meta?.authorization) {
        await this.auditHelper.log({
          entityTypeId: 'insurerVariant',
          entityId: id,
          actionDesc: "VIEW",
          sourceService: "motor-insurance-svc",
          severity: "INFO",
          deltaData: variant,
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
        ...variant,
        iModelName: variant.model?.name || null,
        iFuelTypeName: variant.fuelType?.keyName || null,
        iBodyTypeName: variant.bodyType?.name || null,
        iBodyStyleName: variant.bodyStyle?.name || null,
        gInsurerName: insurer?.companyName || null,
        mVariantName: masterVariant?.name || null,
      };

    } catch (error) {
      if (meta?.authorization) {
        await this.auditHelper.log({
          entityTypeId: 'insurerVariant',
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
      } throw error
    }
  }

  async getInsurerVariant(variantId: string, gInsurerId: string, fuelTypeId?: string, meta?: any) {
    try {
      const relations = {
        model: { select: { name: true, isDeleted: true } },
        fuelType: { select: { keyName: true, code: true, baseKvsId: true, isDeleted: true } },
        bodyType: { select: { name: true, isDeleted: true } },
        bodyStyle: { select: { name: true, isDeleted: true } },
      };

      let variant: any = null;

      // 1. If fuelTypeId is provided, first try matching insurerVariant by fuel directly
      if (fuelTypeId) {
        variant = await this.repo.findFirst(
          "insurerVariant",
          {
            mVariantId: variantId,
            gInsurerId,
            fuelType: {
              OR: [
                { id: fuelTypeId },
                { baseKvsId: fuelTypeId },
                { code: { equals: fuelTypeId, mode: 'insensitive' } },
                { keyName: { equals: fuelTypeId, mode: 'insensitive' } },
              ]
            }
          },
          undefined,
          relations
        );

        // 2. If not found by fuel, variantId may belong to a sibling fuel variant (e.g. Petrol instead of Diesel).
        // Find the sibling master variant matching this fuelTypeId under the same model and name.
        if (!variant) {
          const masterData: any = await safe(
            this.grpcValidator.verify(
              "masters",
              "GetVariant",
              { id: variantId },
              "motor variant",
              { returnData: true }
            )
          );

          if (masterData?.motorModelId && masterData?.name) {
            const siblingVariants: any = await safe(
              this.grpcValidator.verify(
                "masters",
                "ListVariants",
                {
                  filters: {
                    motorModelId: masterData.motorModelId,
                    name: masterData.name,
                    fuelTypeId: fuelTypeId,
                  }
                },
                "motor variant list",
                { returnData: true }
              )
            );

            const matchingMaster = siblingVariants?.items?.[0] || siblingVariants?.[0];
            if (matchingMaster?.id) {
              variant = await this.repo.findFirst(
                "insurerVariant",
                { mVariantId: matchingMaster.id, gInsurerId },
                undefined,
                relations
              );
            }
          }
        }
      }

      // 3. Fallback: match by mVariantId and gInsurerId directly
      if (!variant) {
        variant = await this.repo.findFirst(
          "insurerVariant",
          { mVariantId: variantId, gInsurerId },
          undefined,
          relations
        );
      }

      if (!variant) throw ResponseFactory.notFound(`Variant with ID ${variantId} not found`);
      const [insurer, masterVariant] = await Promise.all([
        variant.gInsurerId
          ? safe(
            this.grpcValidator.verify(
              "masters",
              "GetInsurer",
              { id: variant.gInsurerId },
              "insurer master",
              { returnData: true }
            )
          )
          : null,
        variant.mVariantId
          ? safe(
            this.grpcValidator.verify(
              "masters",
              "GetVariant",
              { id: variant.mVariantId },
              "motor variant",
              { returnData: true }
            )
          )
          : null,
      ]);
      if (!insurer?.companyName || !masterVariant?.name) {
        return ResponseFactory.notFound(`Variant with ID ${variantId} not found`);
      }

      if (variant.model?.isDeleted)
        return ResponseFactory.notFound(`Variant with ID ${variantId} not found - Model is deleted`);
      if (variant.fuelType?.isDeleted)
        return ResponseFactory.notFound(`Variant with ID ${variantId} not found - Fuel Type is deleted`);
      if (variant.bodyType?.isDeleted)
        return ResponseFactory.notFound(`Variant with ID ${variantId} not found - Body Type is deleted`);
      if (variant.bodyStyle?.isDeleted)
        return ResponseFactory.notFound(`Variant with ID ${variantId} not found - Body Style is deleted`);

      // Audit log (optional)
      if (meta?.authorization) {
        await this.auditHelper.log({
          entityTypeId: "insurerVariant",
          entityId: variantId,
          actionDesc: "VIEW",
          sourceService: "motor-insurance-svc",
          severity: "INFO",
          deltaData: variant,
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: "DOMAIN",
        }).catch((err) => console.error("Audit log failed", err));
      }

      let result = {
        ...variant,
        iModelName: variant.model?.name || null,
        iFuelTypeName: variant.fuelType?.keyName || null,
        iFuelTypeCode: variant.fuelType?.code || null,
        iBodyTypeName: variant.bodyType?.name || null,
        iBodyStyleName: variant.bodyStyle?.name || null,
        gInsurerName: insurer?.companyName || null,
        mVariantName: masterVariant?.name || null,
        mseatCapacity: masterVariant?.seatCapacity || null,
        mcarryingCapacity: masterVariant?.carryingCapacity || null,
        mFuelTypeId: masterVariant?.fuelTypeId || null,
        miibCode: masterVariant?.iibCode || null,
        mwheels: masterVariant?.wheels || null,
        mengineCapacity: masterVariant?.engineCapacity || null,


      };
      return result;

    } catch (error) {
      if (meta?.authorization) {
        await this.auditHelper.log({
          entityTypeId: "insurerVariant",
          entityId: variantId,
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
          eventCategory: "DOMAIN",
        }).catch((err) => console.error("Audit log failed", err));
      }
      throw error;
    }
  }


  async updateVariant(id: string, dto: UpdateInsurerVariantDto, meta?: any) {
    try {
      const existing = await this.repo.findUnique("insurerVariant", {
        where: { id, isDeleted: false },
      });
      if (!existing)
        throw ResponseFactory.notFound(`Variant with ID ${id} not found`);

      if (dto.iModelId) {
        const model = await this.prisma.insurerModel.findUnique({
          where: { id: dto.iModelId, isDeleted: false },
          select: { id: true, name: true },
        });
        if (!model)
          throw ResponseFactory.notFound(
            `Insurer Model with ID ${dto.iModelId} not found`
          );
      }

      if (dto.iFuelTypeId) {
        const fuelType = await this.repo.findUnique("insurerKeyValueStore", {
          where: { id: dto.iFuelTypeId, isDeleted: false },
          select: { id: true, keyName: true },
        });
        if (!fuelType)
          throw ResponseFactory.notFound(
            `Fuel Type with ID ${dto.iFuelTypeId} not found`
          );
      }

      if (dto.iBodyTypeId) {
        const bodyType = await this.repo.findUnique("insurerBodyType", {
          where: { id: dto.iBodyTypeId, isDeleted: false },
          select: { id: true, name: true },
        });
        if (!bodyType)
          throw ResponseFactory.notFound(
            `Body Type with ID ${dto.iBodyTypeId} not found`
          );
      }

      if (dto.iBodyStyleId) {
        const bodyStyle = await this.repo.findUnique("insurerBodyStyle", {
          where: { id: dto.iBodyStyleId, isDeleted: false },
          select: { id: true, name: true },
        });
        if (!bodyStyle)
          throw ResponseFactory.notFound(
            `Body Style with ID ${dto.iBodyStyleId} not found`
          );
      }

      const updated: any = await this.repo.update(
        "insurerVariant",
        { id },
        {
          code: dto.code,
          name: dto.name,
          iModelId: dto.iModelId,
          iFuelTypeId: dto.iFuelTypeId,
          iBodyTypeId: dto.iBodyTypeId,
          iBodyStyleId: dto.iBodyStyleId,
          engineCapacity: dto.engineCapacity,
          seatCapacity: dto.seatCapacity,
          carryingCapacity: dto.carryingCapacity,
          wheels: dto.wheels,
          launchYear: dto.launchYear,
          isActive: dto.isActive,
          updatedBy: "user002",
        },
        {
          include: {
            model: { select: { name: true } },
            fuelType: { select: { keyName: true } },
            bodyType: { select: { name: true } },
            bodyStyle: { select: { name: true } },
          },
        }
      );

      const [insurer, masterVariant] = await Promise.all([
        this.grpcValidator.verify(
          "masters",
          "GetInsurer",
          { id: updated.gInsurerId },
          "insurer master",
          { returnData: true }
        ),
        this.grpcValidator.verify(
          "masters",
          "GetVariant",
          { id: updated.mVariantId },
          "motor variant",
          { returnData: true }
        ),
      ]);
      await this.auditHelper
        .log({
          entityTypeId: 'insurerVariant',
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
      return {
        ...updated,
        iModelName: updated.model?.name || null,
        iFuelTypeName: updated.fuelType?.keyName || null,
        iBodyTypeName: updated.bodyType?.name || null,
        iBodyStyleName: updated.bodyStyle?.name || null,
        gInsurerName: insurer?.companyName || null,
        mVariantName: masterVariant?.name || null,
      };
    } catch (error) {
      await this.auditHelper
        .log({
          entityTypeId: 'insurerVariant',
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

  async listVariants(filters: {
    page: number;
    limit: number;
    searchTerm?: string;
    sortBy?: string;
    sortOrder?: "asc" | "desc";
    isActive?: boolean;
    dropdown?: boolean;
    gInsurerId?: string;
    mVariantId?: string;
    iModelId?: string;
    iFuelTypeId?: string;
    iBodyTypeId?: string;
    iBodyStyleId?: string;
    code?: string;
    name?: string;
    launchYear?: number;
    includeDeleted?: boolean;
    createdBy?: string;
    updatedBy?: string;
  }) {
    try {
      const {
        page = 1,
        limit = 10,
        searchTerm,
        sortBy = "createdAt",
        sortOrder = "desc",
        isActive,
        dropdown = false,
        gInsurerId,
        mVariantId,
        iModelId,
        iFuelTypeId,
        iBodyTypeId,
        iBodyStyleId,
        code,
        name,
        launchYear,
        includeDeleted = false,
        createdBy,
        updatedBy,
      } = filters;
      const validatedPage = Math.max(1, page);
      const validatedLimit = Math.max(1, limit);
      const skip = dropdown ? undefined : (validatedPage - 1) * validatedLimit;
      const take = dropdown ? undefined : validatedLimit;
      const allowedSortFields = [
        "name",
        "code",
        "launchYear",
        "createdAt",
        "updatedAt",
      ];
      const orderField = allowedSortFields.includes(sortBy)
        ? sortBy
        : "createdAt";
      const orderDirection = sortOrder === "asc" ? "asc" : "desc";

      const where: any = {};
      if (!includeDeleted) {
        where.isDeleted = false;
      }

      if (createdBy) where.createdBy = createdBy;
      if (updatedBy) where.updatedBy = updatedBy;
      if (gInsurerId) where.gInsurerId = gInsurerId;
      if (mVariantId) where.mVariantId = mVariantId;
      if (iModelId) where.iModelId = iModelId;
      if (iFuelTypeId) where.iFuelTypeId = iFuelTypeId;
      if (iBodyTypeId) where.iBodyTypeId = iBodyTypeId;
      if (iBodyStyleId) where.iBodyStyleId = iBodyStyleId;
      if (code) where.code = { contains: code, mode: "insensitive" };
      if (name) where.name = { contains: name, mode: "insensitive" };
      if (launchYear) where.launchYear = launchYear;
      if (isActive !== undefined) where.isActive = isActive;
      if (searchTerm && searchTerm !== 'undefined') {
        where.OR = [
          { name: { contains: searchTerm, mode: "insensitive" } },
          { code: { contains: searchTerm, mode: "insensitive" } },
        ];
      }


      const selectInclude: any = dropdown
        ? {
          select: {
            id: true,
            code: true,
            name: true,
            iModelId: true,
            model: { select: { name: true, isDeleted: true } },
            gInsurerId: true,
            mVariantId: true,
          }
        }
        : {
          include: {
            model: { select: { name: true, isDeleted: true } },
            fuelType: { select: { keyName: true, isDeleted: true } },
            bodyType: { select: { name: true, isDeleted: true } },
            bodyStyle: { select: { name: true, isDeleted: true } },
          }
        };

      const [items, totalItems] = await Promise.all([
        this.repo.findAll("insurerVariant", {
          where,
          skip,
          take,
          orderBy: { [orderField]: orderDirection },
          ...selectInclude,
        }),
        dropdown ? Promise.resolve(0) : this.repo.count("insurerVariant", where),
      ]);

      const enrichedItems = await Promise.all(
        items.map(async (item: any) => {
          try {
            if (item.model?.isDeleted) {
              return null;
            }

            if (item.fuelType?.isDeleted) {
              return null;
            }

            if (item.bodyType?.isDeleted) {
              return null;
            }

            if (item.bodyStyle?.isDeleted) {
              return null;
            }
            const [insurer, masterVariant] = await Promise.all([
              safe(this.grpcValidator.verify(
                "masters",
                "GetInsurer",
                { id: item.gInsurerId },
                "insurer master",
                { returnData: true }
              )),
              safe(this.grpcValidator.verify(
                "masters",
                "GetVariant",
                { id: item.mVariantId },
                "motor variant",
                { returnData: true }
              )),
            ]);

            if (!insurer?.companyName || !masterVariant?.name) {
              return null;
            }

            const baseData: any = {
              id: item.id,
              code: item.code,
              name: item.name,
              gInsurerId: item.gInsurerId,
              gInsurerName: insurer?.companyName || null,
              mVariantId: item.mVariantId,
              mVariantName: masterVariant?.name || null,
              iModelId: item.iModelId,
              iModelName: item.model?.name || null,
              isActive: item.isActive,
              isDeleted: item.isDeleted,
              createdAt: item.createdAt,
              updatedAt: item.updatedAt,
            };

            if (!dropdown) {
              baseData.iFuelTypeId = item.iFuelTypeId;
              baseData.iFuelTypeName = item.fuelType?.keyName || null;
              baseData.iBodyTypeId = item.iBodyTypeId;
              baseData.iBodyTypeName = item.bodyType?.name || null;
              baseData.iBodyStyleId = item.iBodyStyleId;
              baseData.iBodyStyleName = item.bodyStyle?.name || null;
              baseData.engineCapacity = item.engineCapacity;
              baseData.seatCapacity = item.seatCapacity;
              baseData.carryingCapacity = item.carryingCapacity;
              baseData.wheels = item.wheels;
              baseData.launchYear = item.launchYear;
            }

            return baseData;
          } catch {
            return null;
          }
        })
      );

      const validItems = enrichedItems.filter(Boolean);

      if (dropdown) {
        return {
          items: validItems,
          totalItems: validItems.length,
          currentPage: 1,
          limit: validItems.length,
          totalPages: 1,
        };
      }

      return {
        items: validItems,
        totalItems: validItems.length,
        currentPage: validatedPage,
        limit: validatedLimit,
        totalPages: Math.ceil((totalItems as number) / validatedLimit),
      };
    } catch (error) {
      this.logger.error(
        {
          action: "LIST_INSURER_VARIANT_ERROR",
          error: error.message,
          stack: error.stack,
          filters,

        },
        "Error occurred while listing insurer variant"
      );

      throw error;
    }
  }

  async deleteVariant(ids: string[], meta?: any) {
    try {
      const existing: any = await this.repo.findAll("insurerVariant", {
        where: {
          id: { in: ids },
          isDeleted: false,
        },
        select: { id: true },
      });
      const foundIds = existing.map((item) => item.id);

      if (existing.length !== ids.length) {
        const notFoundIds = ids.filter((id) => !foundIds.includes(id));
        throw ResponseFactory.badRequest(
          `Variant(s) with ID(s) ${notFoundIds.join(", ")} not found or already deleted`
        );
      }

      await this.repo.updateMany(
        "insurerVariant",
        { id: { in: ids } },
        {
          isDeleted: true,
          deletedAt: new Date(),
          deletedBy: meta?.createdBy,
        }
      );
      await this.auditHelper
        .log({
          entityTypeId: 'insurerVariant',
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
      return { deleted: ids.length, ids };
    } catch (error) {
      await this.auditHelper
        .log({
          entityTypeId: 'insurerVariant',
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
