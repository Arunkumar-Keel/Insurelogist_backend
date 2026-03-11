import { Inject, Injectable, OnModuleInit } from "@nestjs/common";
import {
  CreateInsurerStateDto,
  UpdateInsurerStateDto,
} from "./dto/insurer-state.dto";
import { PrismaService } from "../../prisma/prisma.service";
import { buildQueryOptions } from "@app/shared/utils/query-utils";
import { AuditPublisher } from "@app/shared/audit-log/audit-publisher";
import type { Logger } from "pino";
import { RepositoryService } from "@app/shared/repositories/prisma.respository";
import { ResponseFactory } from "@app/shared";
import { DynamicGrpcValidationService } from "@app/shared/grpc/validation/dynamic-grpc-validation.service";
@Injectable()
export class InsurerStateService implements OnModuleInit {
  constructor(
    private readonly prisma: PrismaService,
    private readonly repo: RepositoryService,
    private readonly grpcValidator: DynamicGrpcValidationService,
    private readonly auditHelper: AuditPublisher,
    @Inject("LOGGER") private readonly logger: Logger
  ) {
  }

  onModuleInit() { }

  private async fetchExternalNames(gInsurerId: string, gStateId: string) {
    let insurer: any = null;
    let state: any = null;

    try {
      insurer = await this.grpcValidator.verify(
        "masters",
        "GetInsurer",
        { id: gInsurerId },
        "insurer master",
        { returnData: true }
      );
    } catch (err) {
      this.logger.warn(
        { gInsurerId, error: err.message },
        "Insurer not found in master service"
      );
    }

    try {
      state = await this.grpcValidator.verify(
        "masters",
        "GetGeneralState",
        { id: gStateId },
        "general state",
        { returnData: true }
      );
    } catch (err) {
      this.logger.warn(
        { gStateId, error: err.message },
        "State not found in master service"
      );
    }

    return {
      gInsurerName: insurer?.companyName || null,
      gStateName: state?.name || null,
    };
  }



  async createState(dto: CreateInsurerStateDto, meta?: any) {
    try {
      const insurer = await this.grpcValidator.verify(
        "masters",
        "GetInsurer",
        { id: dto.gInsurerId },
        "insurer master",
        { returnData: true }
      );

      const state = await this.grpcValidator.verify(
        "masters",
        "GetGeneralState",
        { id: dto.gStateId },
        "general state",
        { returnData: true }
      );

      const countryExists = await this.repo.findActiveById("insurerCountry",
        dto.iCountryId,
      );

      if (!countryExists) {
        throw ResponseFactory.notFound(
          `Country with ID ${dto.iCountryId} does not exist`
        );
      }

      const existingState: any = await this.repo.findFirst("insurerState", {
        isDeleted: false,
        OR: [{ name: dto.name }, { code: dto.code }],
      });

      if (existingState) {
        const field = existingState.name === dto.name ? "name" : "code";
        throw ResponseFactory.badRequest(
          `State with ${field} "${dto[field]}" already exists`
        );
      }

      const created: any = await this.repo.create("insurerState", {
        gInsurerId: dto.gInsurerId,
        gStateId: dto.gStateId,
        iCountryId: dto.iCountryId,
        name: dto.name,
        code: dto.code,
        stateCode: dto.stateCode,
        isActive: dto.isActive ?? true,
        createdBy: meta?.createdBy,
      });
      this.auditHelper
        .log({
          entityTypeId: 'insurerState',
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
      this.logger.info(
        {
          action: "CREATE_STATE_SUCCESS",
          stateId: created.id,
          name: created.name,
        },
        "State created successfully"
      );

      return {
        id: created.id,
        gInsurerId: created.gInsurerId,
        gStateId: created.gStateId,
        iCountryId: created.iCountryId,
        name: created.name,
        code: created.code,
        stateCode: created.stateCode,
        isActive: created.isActive ?? true,
        createdBy: created.createdBy,
        gInsurerName: insurer.companyName,
        gStateName: state.name,
      };
    } catch (error) {
      this.logger.error(
        { action: "CREATE_STATE_ERROR", error: error.message },
        "Error creating state"
      );
      this.auditHelper
        .log({
          entityTypeId: 'insurerState',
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

  async getState(id: string, meta?: any) {
    try {
      const state: any = await this.repo.findActiveById(
        "insurerState",
        id,
        undefined,
        { country: true }
      );
      if (!state) {
        this.logger.warn({ action: "VIEW", stateId: id }, "State not found");
        throw ResponseFactory.notFound(`State with ID ${id} not found`);
      }
      const { gInsurerName, gStateName } = await this.fetchExternalNames(
        state.gInsurerId,
        state.gStateId
      );
      if (
        (state.gInsurerId && !gInsurerName) ||
        (state.gStateId && !gStateName)
      ) {
        return ResponseFactory.notFound(`State with ID ${id} not found`);

      }
      this.logger.info(
        { action: "CREATE_STATE_SUCCESS", stateId: id },
        "State fetched successfully"
      );
      if (meta?.authorization) {
        await this.auditHelper.log({
          entityTypeId: 'insurerState',
          entityId: id,
          actionDesc: "VIEW",
          sourceService: "motor-insurance-svc",
          severity: "INFO",
          fullAfterData: state,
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
      return {
        ...state,
        gInsurerName,
        gStateName,
      };
    } catch (error) {
      this.logger.error(
        { action: "VIEW", stateId: id, error: error.message },
        "Error fetching state"
      );
      if (meta?.authorization) {

        await this.auditHelper.log({
          entityTypeId: 'insurerState',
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

  async getStateByInsurerId(gInsurerId: string, gStateId: string) {
    try{
    const state = await this.repo.findFirst('insurerState', {
      gInsurerId,
      gStateId,

    });
console.log(state,"stateeee")
    if (!state) {
      throw ResponseFactory.notFound("State mapping not found");
    }

    return state;
  }catch(err){
    throw err
  }
  }
  async listStates(
    page: number = 1,
    limit: number = 10,
    iCountryId?: string,
    filters: Record<string, any> = {},
    sortBy: string = "createdAt",
    sortOrder: "asc" | "desc" = "desc",
    searchTerm?: string,
    dropdown: boolean = false
  ) {
    try {
      const parsedPage = page && page > 0 ? Number(page) : 1;
      const parsedLimit = limit && limit > 0 ? Number(limit) : 10;

      // Normalize filters
      const normalizedFilters = { ...filters };
      if ("active" in normalizedFilters) {
        normalizedFilters.isActive = normalizedFilters.active;
        delete normalizedFilters.active;
      }

      const allFilters = {
        ...normalizedFilters,
        iCountryId,
      };

      const { where, orderBy, take, skip } = buildQueryOptions({
        entityName: "insurerState",
        filters: allFilters,
        sortBy,
        sortOrder,
        searchTerm,
        page: parsedPage,
        limit: parsedLimit,
        dropdown,
      });

      let items: any[];

      if (dropdown) {
        items = await this.repo.findAll("insurerState", {
          where,
          orderBy,
          take,
          skip,
          include: {
            country: {
              select: { id: true, name: true },
            },
          },
        });
      } else {
        items = await this.prisma.insurerState.findMany({
          where,
          orderBy,
          take,
          skip,
          include: {
            country: true,
          },
        });
      }


      const externalNames = await Promise.all(
        items.map((state) =>
          this.fetchExternalNames(state.gInsurerId, state.gStateId)
        )
      );


      const validData = items
        .map((state, index) => ({
          state,
          external: externalNames[index],
        }))
        .filter(
          ({ external }) =>
            external.gInsurerName && external.gStateName
        );
      const responseItems = validData.map(({ state, external }) => {
        if (dropdown) {
          return {
            id: state.id,
            name: state.name,
            code: state.code,
            iCountryId: state.iCountryId,
            gInsurerName: external.gInsurerName,
            gStateName: external.gStateName,
            country: state.country
              ? {
                id: state.country.id,
                name: state.country.name,
              }
              : null,
          };
        }

        return {
          id: state.id,
          gInsurerId: state.gInsurerId,
          gStateId: state.gStateId,
          iCountryId: state.iCountryId,
          name: state.name,
          code: state.code,
          stateCode: state.stateCode,
          isActive: state.isActive,
          isDeleted: state.isDeleted,
          createdBy: state.createdBy,
          updatedBy: state.updatedBy,
          deletedBy: state.deletedBy,
          createdAt: state.createdAt,
          updatedAt: state.updatedAt,
          deletedAt: state.deletedAt,
          gInsurerName: external.gInsurerName,
          gStateName: external.gStateName,
          country: state.country
            ? {
              id: state.country.id,
              name: state.country.name,
            }
            : null,
        };
      });

      const finalTotal = responseItems.length;

      return {
        items: responseItems,
        total: finalTotal,
        currentPage: parsedPage,
        totalPages: Math.ceil(finalTotal / parsedLimit),
        limit: parsedLimit,
      };
    } catch (error) {
      this.logger.error(
        {
          action: "LIST_INSURER_STATE_ERROR",
          error: error.message,
          stack: error.stack,
          filters,
          page,
          limit,
        },
        "Error occurred while listing insurer state"
      );

      throw error;
    }
  }


  async updateState(id: string, dto: UpdateInsurerStateDto, meta?: any) {
    try {
      const existing: any = await this.repo.findUnique("insurerState", {
        where: { id, isDeleted: false },
      });

      if (!existing) {
        this.logger.warn(
          { action: "UPDATE_STATE_NOT_FOUND", stateId: id },
          "State not found"
        );

        throw ResponseFactory.notFound(`State with ID ${id} not found`);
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

      if (dto.gStateId) {
        await this.grpcValidator.verify(
          "masters",
          "GetGeneralState",
          { id: dto.gStateId },
          "general state",
          { returnData: true }
        );
      }

      if (dto.iCountryId) {
        const countryExists = await this.prisma.insurerCountry.findUnique({
          where: { id: dto.iCountryId },
        });

        if (!countryExists) {
          throw ResponseFactory.notFound(
            `Country with ID ${dto.iCountryId} does not exist`
          );
        }
      }

      // Check for duplicates
      if (dto.name || dto.code) {
        const duplicate = await this.prisma.insurerState.findFirst({
          where: {
            iCountryId: dto.iCountryId || existing.iCountryId,
            isDeleted: false,
            NOT: { id },
            OR: [
              ...(dto.name ? [{ name: dto.name }] : []),
              ...(dto.code ? [{ code: dto.code }] : []),
            ],
          },
        });

        if (duplicate) {
          const field =
            dto.name && duplicate.name === dto.name ? "name" : "code";
          throw ResponseFactory.badRequest(
            `State with ${field} "${dto[field]}" already exists in this country`
          );
        }
      }

      const updated = await this.prisma.insurerState.update({
        where: { id },
        data: {
          ...(dto.gInsurerId && { gInsurerId: dto.gInsurerId }),
          ...(dto.gStateId && { gStateId: dto.gStateId }),
          ...(dto.iCountryId && { iCountryId: dto.iCountryId }),
          ...(dto.name && { name: dto.name }),
          ...(dto.code && { code: dto.code }),
          ...(dto.stateCode && { stateCode: dto.stateCode }),
          ...(dto.isActive !== undefined && { isActive: dto.isActive }),
          ...(dto.updatedBy && { updatedBy: dto.updatedBy }),
        },
        include: {
          country: true,
        },
      });

      // Fetch names for response (use updated values or existing ones)
      const { gInsurerName, gStateName } = await this.fetchExternalNames(
        updated.gInsurerId,
        updated.gStateId
      );
      this.logger.info(
        { action: "UPDATE_STATE_SUCCESS", stateId: id },
        "State updated successfully"
      );

      await this.auditHelper
        .log({
          entityTypeId: 'insurerState',
          entityId: updated.id,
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
        .catch((err) =>
          this.logger.error({ action: "AUDIT_LOG_FAILED", error: err.message })
        );
      return {
        ...updated,
        gInsurerName,
        gStateName,
      };
    } catch (error) {
      this.logger.error(
        { action: "UPDATE_STATE_ERROR", stateId: id, error: error.message },
        "Error updating state"
      );

      await this.auditHelper
        .log({
          entityTypeId: 'insurerState',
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
        .catch((err) =>
          this.logger.error({ action: "AUDIT_LOG_FAILED", error: err.message })
        );

      throw error;
    }
  }

  async deleteState(ids: string[] | string, meta?: any) {
    try {
      const idArray = Array.isArray(ids) ? ids : [ids];

      const existing: any = await this.repo.findAll("insurerState", {
        where: {
          id: { in: idArray },
          isDeleted: false,
        },
      });

      const foundIds = existing.map((state) => state.id);
      const notFoundIds = idArray.filter((id) => !foundIds.includes(id));

      if (notFoundIds.length > 0) {
        this.logger.warn(
          {
            action: "DELETE_STATE_NOT_FOUND",
            notFoundIds,
          },
          `States not found or already deleted: ${notFoundIds.join(", ")}`
        );
        throw ResponseFactory.notFound(
          `Insurer States with IDs ${notFoundIds.join(", ")} not found or already deleted`
        );
      }

      await this.repo.updateMany(
        "insurerState",
        { id: { in: idArray } },
        { isDeleted: true }
      );
      this.logger.info(
        {
          action: "DELETE_STATE_SUCCESS",
          deletedIds: foundIds,
          count: foundIds.length,
        },
        "States deleted successfully"
      );
      await Promise.all(
        existing.map((state) =>
          this.auditHelper.log({
            entityTypeId: 'insurerState',
            entityId: foundIds.join(','),
            actionDesc: "DELETE",
            sourceService: "motor-insurance-svc",
            severity: "INFO",
            deltaData: { deletedIds: foundIds },
            fullAfterData: null,
            requestId: meta?.requestId,
            correlationId: meta?.correlationId,
            ipAddress: meta?.ipAddress,
            userAgent: meta?.userAgent,
            performedByName: meta?.username,
            performedBy: meta?.createdBy,
            eventCategory: 'DOMAIN',
          })
        )
      );
    } catch (error) {
      this.logger.error(
        {
          action: "DELETE",
          error: error.message,
          stack: error.stack,
        },
        "Error occurred while deleting states"
      );

      await this.auditHelper
        .log({
          entityTypeId: 'insurerState',
          entityId: Array.isArray(ids) ? ids.join(",") : ids,
          actionDesc: "DELETE",
          sourceService: "motor-insurance-svc",
          severity: "ERROR",
          metadata: { error: error.message, stack: error.stack },
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          fullBeforeData: null,
          fullAfterData: null,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: 'DOMAIN',
        })
        .catch((err) =>
          this.logger.error({ action: "AUDIT_LOG_FAILED", error: err.message })
        );
    }
  }

  async getStatesByCountry(iCountryId: string, page = 1, limit = 10) {
    return this.listStates(page, limit, iCountryId);
  }
}
