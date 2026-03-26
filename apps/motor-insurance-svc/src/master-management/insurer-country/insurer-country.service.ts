import { Inject, Injectable } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import {
  CreateInsurerCountryDto,
  UpdateInsurerCountryDto,
} from "./dto/insurer-country.dto";
import { buildQueryOptions } from "@app/shared/utils/query-utils";
import { AuditPublisher } from "@app/shared/audit-log/audit-publisher";
import type { Logger } from "pino";
import { RepositoryService } from "@app/shared/repositories/prisma.respository";
import { ResponseFactory } from "@app/shared";
import { DynamicGrpcValidationService } from "@app/shared/grpc/validation/dynamic-grpc-validation.service";

@Injectable()
export class InsurerCountryService {

  constructor(
    private readonly prisma: PrismaService,
    private readonly repo: RepositoryService,
    private readonly grpcValidator: DynamicGrpcValidationService,
    private readonly auditHelper: AuditPublisher,
    @Inject("LOGGER") private readonly logger: Logger
  ) {

  }

  onModuleInit() { }

  /**
   * Helper method to enrich a single country item with insurer and country names
   */
  private async enrichCountryItem(country: any) {
    let gInsurerName;
    let gCountryName;
    try {
      const insurer = await this.grpcValidator.verify(
        "masters",
        "GetInsurer",
        { id: country.gInsurerId },
        "insurer master",
        { returnData: true }
      );
      gInsurerName = insurer?.companyName;
    } catch (error) {
      this.logger.warn(
        { gInsurerId: country.gInsurerId, error: error.message },
        "Failed to fetch insurer name"
      );
    }

    try {
      const generalCountry = await this.grpcValidator.verify(
        "masters",
        "GetGeneralCountry",
        { id: country.gCountryId },
        "general country",
        { returnData: true }
      );
      gCountryName = generalCountry?.name;
    } catch (error) {
      this.logger.warn(
        { gCountryId: country.gCountryId, error: error.message },
        "Failed to fetch country name"
      );
    }

    return {
      id: country.id,
      gInsurerId: country.gInsurerId,
      gCountryId: country.gCountryId,
      name: country.name,
      code: country.code,
      countryCode: country.countryCode,
      isActive: country.isActive,
      isDeleted: country.isDeleted,
      createdBy: country.createdBy,
      updatedBy: country.updatedBy,
      createdAt: country.createdAt,
      updatedAt: country.updatedAt,
      deletedAt: country.deletedAt,
      gInsurerName,
      gCountryName,
    };
  }
private async enrichRcVehicle(vehicle: any) {

  let make;
  let model;
  let variant;
  let rto;

  try {
    const makeRes = await this.grpcValidator.verify(
      "masters",
      "GetMotorMake",
      { id: vehicle.mMakeId },
      "motor make",
      { returnData: true }
    );

    make = makeRes
      ? { id: vehicle.mMakeId, name: makeRes.name }
      : null;

  } catch (error) {
    this.logger.warn(
      { mMakeId: vehicle.mMakeId, error: error.message },
      "Failed to fetch make"
    );
  }

  try {
    const modelRes = await this.grpcValidator.verify(
      "masters",
      "GetMotorModel",
      { id: vehicle.mModelId },
      "motor model",
      { returnData: true }
    );

    model = modelRes
      ? { id: vehicle.mModelId, name: modelRes.name }
      : null;

  } catch (error) {
    this.logger.warn(
      { mModelId: vehicle.mModelId, error: error.message },
      "Failed to fetch model"
    );
  }

  try {
    const variantRes = await this.grpcValidator.verify(
      "masters",
      "GetMotorVariant",
      { id: vehicle.mVariantId },
      "motor variant",
      { returnData: true }
    );

    variant = variantRes
      ? { id: vehicle.mVariantId, name: variantRes.name }
      : null;

  } catch (error) {
    this.logger.warn(
      { mVariantId: vehicle.mVariantId, error: error.message },
      "Failed to fetch variant"
    );
  }

  try {
    const rtoRes = await this.grpcValidator.verify(
      "masters",
      "GetMotorRto",
      { id: vehicle.mRtoId },
      "motor rto",
      { returnData: true }
    );

    rto = rtoRes
      ? { id: vehicle.mRtoId, name: rtoRes.name }
      : null;

  } catch (error) {
    this.logger.warn(
      { mRtoId: vehicle.mRtoId, error: error.message },
      "Failed to fetch rto"
    );
  }

  return {
    ...vehicle,
    make,
    model,
    variant,
    rto
  };
}
  async createCountry(payload: { meta?: any } & CreateInsurerCountryDto) {
    const { meta, ...dto } = payload;
    try {
      const insurer = await this.grpcValidator.verify(
        "masters",
        "GetInsurer",
        { id: dto.gInsurerId },
        "insurer master",
        { returnData: true }
      );
      const country = await this.grpcValidator.verify(
        "masters",
        "GetGeneralCountry",
        { id: dto.gCountryId },
        "general country",
        { returnData: true }
      );


      const created: any = await this.repo.create("insurerCountry", {
        gInsurerId: dto.gInsurerId,
        gCountryId: dto.gCountryId,
        code: dto.code,
        name: dto.name,
        countryCode: dto.countryCode,
        isActive: dto.isActive ?? true,
        isDeleted: false,
      });
      this.logger.info(
        {
          action: "CREATE_INSURER_COUNTRY_SUCCESS",
          id: created.id,
          name: created.name,
          code: created.code,
          requestId: meta?.requestId,
        },
        "Insurer Country created successfully"
      );

      // Fire-and-forget audit for success
      this.auditHelper
        .log({
          entityTypeId: 'insurerCountry',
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

      let result = await this.enrichCountryItem({
        ...created,
        gInsurerName: insurer.companyName,
        gCountryName: country.name,
      });
      return result
    } catch (err: any) {
      this.auditHelper
        .log({
          entityTypeId: 'insurerCountry',
          actionDesc: "CREATE",
          sourceService: "motor-insurance-svc",
          severity: "ERROR",
          metadata: { error: err.message },
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: 'DOMAIN',
        })
        .catch((err) => console.error("Audit log failed", err));

      // Throw the actual business error for API response
      if (err.code === "P2002") {
        ResponseFactory.conflict(
          `Country with this ${err.meta?.target?.join(", ")} already exists`
        );
      }

      ResponseFactory.internalError(err.message || "Internal server error");
    }
  }

  async getCountry(id: string, meta?: any) {
    try {
      const country = await this.repo.findActiveById("insurerCountry",
        id,
      ) as any;

      if (!country) {
        throw ResponseFactory.notFound(`Country with ID ${id} not found`);
      }


      const enrichedCountry = await this.enrichCountryItem(country);

      // Check for missing names
      if ((enrichedCountry.gInsurerId && !enrichedCountry.gInsurerName) ||
        (enrichedCountry.gCountryId && !enrichedCountry.gCountryName)) {
        throw ResponseFactory.notFound(`Country with ID ${id} not found`);

      }
      if (meta?.authorization) {
        await this.auditHelper.log({
          entityTypeId: 'insurerCountry',
          entityId: country.id,
          actionDesc: "VIEW",
          sourceService: "motor-insurance-svc",
          severity: "INFO",
          deltaData: country,
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: 'DOMAIN',
        })
          .catch((err) => console.error("Audit log failed", err));
      } return await this.enrichCountryItem(country);

    } catch (error) {
      this.logger.error(
        { action: "GET_COUNTRY_ERROR", id, error: error.message },
        "Error fetching country"
      );
      if (meta?.authorization) {

        await this.auditHelper.log({
          entityTypeId: 'insurerCountry',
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

  async listCountries(
    page: number,
    limit: number,
    filters: Record<string, any> = {},
    sortBy: string = "name",
    sortOrder: "asc" | "desc" = "asc",
    searchTerm?: string,
    dropdown: boolean = false
  ) {
    try {
      const parsedPage = page && page > 0 ? Number(page) : 0;
      const parsedLimit = limit && limit > 0 ? Number(limit) : 0;

      const { where, orderBy, take, skip, select } = buildQueryOptions({
        entityName: "insurerCountry",
        filters,
        sortBy,
        sortOrder,
        searchTerm,
        page: parsedPage,
        limit: parsedLimit,
        dropdown,
      });

      let items: any[];
      let total: number;

      if (dropdown) {
        items = await this.repo.findAll("insurerCountry", {
          where,
          orderBy,
          take,
          skip,
          select,
        });
        total = items.length;
      } else {
        [items, total] = await this.prisma.$transaction([
          this.prisma.insurerCountry.findMany({
            where,
            orderBy,
            take,
            skip,
          }),
          this.prisma.insurerCountry.count({ where }),
        ]);
      }

      const enrichmentResults = await Promise.allSettled(
        items.map((country) => this.enrichCountryItem(country))
      );

      const enrichedItems = enrichmentResults
        .filter(
          (result): result is PromiseFulfilledResult<any> =>
            result.status === "fulfilled"
        )
        .map((result) => result.value)
        .filter(
          (item) =>
            !(item.gInsurerId && !item.gInsurerName) &&
            !(item.gCountryId && !item.gCountryName)
        );

      return {
        items: enrichedItems,
        total,
        currentPage: parsedPage,
        totalPages: parsedLimit > 0 ? Math.ceil(total / parsedLimit) : 1,
        limit: parsedLimit,
      };
    } catch (error) {
      this.logger.error(
        {
          action: "LIST_COUNTRY_ERROR",
          error: error.message,
          stack: error.stack,
          filters,
          page,
          limit,
        },
        "Error occurred while listing insurer countries"
      );

      throw error;
    }
  }

  async updateCountry(id: string, dto: UpdateInsurerCountryDto, meta?: any) {
    try {
      const existing = await this.prisma.insurerCountry.findUnique({
        where: { id },
      });

      if (!existing) {
        this.logger.warn(
          {
            action: "UPDATE_INSURER_COUNTRY_NOT_FOUND",
            id,
            requestId: meta?.requestId,
          },
          "Insurer Country not found for update"
        );
        throw ResponseFactory.notFound(
          `Insurer Country with ID ${id} not found`
        );
      }

      if (dto.code && dto.code !== existing.code) {
        const duplicate = await this.prisma.insurerCountry.findFirst({
          where: {
            gInsurerId: existing.gInsurerId,
            code: dto.code,
            isDeleted: false,
            NOT: { id },
          },
        });
        if (duplicate) {
          this.logger.warn(
            {
              action: "UPDATE_INSURER_COUNTRY_DUPLICATE",
              id,
              requestId: meta?.requestId,
            },
            "Duplicate country exists"
          );
          throw ResponseFactory.conflict(
            `Country with code "${dto.code}" already exists`
          );
        }
      }

      // Check duplicate name
      if (dto.name && dto.name !== existing.name) {
        const duplicate = await this.prisma.insurerCountry.findFirst({
          where: {
            gInsurerId: existing.gInsurerId,
            name: dto.name,
            isDeleted: false,
            NOT: { id },
          },
        });
        if (duplicate) {
          this.logger.warn(
            {
              action: "UPDATE_INSURER_COUNTRY_DUPLICATE",
              id,
              requestId: meta?.requestId,
            },
            "Duplicate country exists"
          );
          throw ResponseFactory.conflict(
            `Country with name "${dto.name}" already exists`
          );
        }
      }

      const updatedCountry = await this.repo.update(
        "insurerCountry",
        { id },
        {
          name: dto.name ?? existing.name,
          code: dto.code ?? existing.code,
          countryCode: dto.countryCode ?? existing.countryCode,
          isActive: dto.isActive ?? existing.isActive,
          updatedBy: dto.createdBy ?? existing.updatedBy,
          updatedAt: new Date(),
        }
      );

      // Log success in pino logger
      this.logger.info(
        {
          action: "UPDATE_INSURER_COUNTRY_SUCCESS",
          id,
          requestId: meta?.requestId,
        },
        "Insurer Country updated successfully"
      );

      // Fire-and-forget audit for success
      await this.auditHelper
        .log({
          entityTypeId: 'insurerCountry',
          entityId: id,
          actionDesc: "UPDATE",
          sourceService: "motor-insurance-svc",
          severity: "INFO",
          fullBeforeData: existing,
          fullAfterData: updatedCountry,
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: 'DOMAIN',
        })
        .catch((err) => this.logger.error({ err }, "Audit log failed"));

      // Return enriched data
      return await this.enrichCountryItem(updatedCountry);
    } catch (error) {
      this.logger.error(
        { action: "UPDATE_COUNTRY_ERROR", id, error: error.message },
        "Error updating country"
      );

      await this.auditHelper
        .log({
          entityTypeId: 'insurerCountry',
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

  async deleteCountry(ids: string[] | string, meta?: any) {
    const idArray = Array.isArray(ids) ? ids : [ids];
    const validIds = idArray.filter((id) => id && id.trim() !== "");

    if (validIds.length === 0) {
      throw ResponseFactory.badRequest("No valid IDs provided for deletion");
    }

    const existingCountries: any = await this.repo.findAll("insurerCountry", {
      where: { id: { in: validIds }, isDeleted: false },
    });

    const foundIds = existingCountries.map((c) => c.id);
    const notFoundIds = validIds.filter((id) => !foundIds.includes(id));

    if (notFoundIds.length > 0) {
      throw ResponseFactory.notFound(
        `Countries with IDs ${notFoundIds.join(", ")} not found or already deleted`
      );
    }

    try {
      await this.repo.updateMany(
        "insurerCountry",
        { id: { in: foundIds } },
        {
          isDeleted: true,
          deletedAt: new Date(),
          updatedAt: new Date(),
        }
      );

      this.logger.info(
        {
          action: "DELETE_COUNTRY_SUCCESS",
          ids: foundIds,
          requestId: meta?.requestId,
        },
        "Countries deleted successfully"
      );

      await Promise.all(
        existingCountries.map((country) =>
          this.auditHelper
            .log({
              entityTypeId: 'insurerCountry',
              entityId: country.id,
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
            .catch((err) => console.error("Audit log failed", err))
        )
      );

      return { message: `${foundIds.length} country(s) deleted successfully` };
    } catch (error) {
      this.logger.error(
        { action: "DELETE_COUNTRY_ERROR", ids: foundIds, error: error.message },
        "Error deleting countries"
      );

      await Promise.all(
        foundIds.map((id) =>
          this.auditHelper
            .log({
              entityTypeId: 'insurerCountry',
              entityId: id,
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
            .catch((err) => console.error("Audit log failed", err))
        )
      );

      throw error;
    }
  }



}
