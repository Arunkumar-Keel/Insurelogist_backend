import { Inject, Injectable } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { CreateMakeDto, UpdateMakeDto } from "./dtos/motor-make.dto";
import { CreateModelDto, UpdateModelDto } from "./dtos/motor-model.dto";
import { CreateVariantDto, UpdateVariantDto } from "./dtos/motor-variant.dto";
import { RepositoryService } from "@app/shared/repositories/prisma.respository";
import { buildQueryOptions } from "@app/shared/utils/query-utils";
import { RpcException } from "@nestjs/microservices";
import { status } from "@grpc/grpc-js/build/src";
import { ResponseFactory } from "@app/shared";
import { ResponseMessages } from "@app/shared/utils/response-messages";
import { MotorMake, MotorModel } from "./interfaces/motor-make.interface";
import { VehicleVariant } from "./interfaces/motor-variant.interface";
import { FileUploadService } from "@app/shared/uploads/file-upload/file-upload.service";
import { AuditPublisher } from "@app/shared/audit-log/audit-publisher";
import type { Logger } from "pino";
import { VehicleModel } from "./interfaces/motor-model.interface";
@Injectable()
export class MmvService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly fileUploadService: FileUploadService,
    private readonly auditHelper: AuditPublisher,
    private readonly repo: RepositoryService,
    @Inject("LOGGER") private readonly logger: Logger,
  ) {}

  private makeResponse(item: any): any {
    return {
      id: item?.id,
      name: item?.name,
      logo: item?.logo,
      motorCategoryId: item?.motorCategoryId,
      isActive: item?.isActive,
      createdAt: item?.createdAt,
      updatedAt: item?.updatedAt,
      motorCategory: item?.motorCategory
        ? {
            id: item?.motorCategory?.id,
            keyName: item?.motorCategory?.keyName,
          }
        : null,
    };
  }
  async createMake(payload: { meta?: any } & CreateMakeDto) {
    const { meta, ...dto } = payload;
    try {
      const existingMake = await this.repo.findFirst("motorMake", {
        name: dto.name,
        isDeleted: false,
      });
      if (existingMake) {
        this.logger.warn({ action: "CREATE_MAKE_DUPLICATE", name: dto.name });

        return ResponseFactory.conflict(ResponseMessages.MAKE.ALREADY_EXISTS);
      }

      const category = await this.repo.findFirst("generalKeyValueStore", {
        id: dto.motorCategoryId,
        isDeleted: false,
      });

      if (!category) {
        this.logger.warn({
          action: "CREATE_MODEL_CATEGORY_NOT_FOUND",
          message: ResponseMessages.CATEGORY.NOT_FOUND,
          motorCategoryId: dto.motorCategoryId,
        });
        return ResponseFactory.notFound(ResponseMessages.CATEGORY.NOT_FOUND);
      }

      const make = await this.repo.create<MotorMake, Partial<MotorMake>>(
        "motorMake",
        {
          name: dto.name,
          logo: dto.logo,
          motorCategoryId: dto.motorCategoryId,
          isActive: dto.isActive ?? true,
          createdBy: meta?.createdBy,
        },
      );
      this.logger.info({ action: "CREATE_MAKE_SUCCESS", id: make.id });
      await this.auditHelper
        .log({
          entityTypeId: "motorMake",
          actionDesc: "CREATE",
          entityId: make.id,
          sourceService: "master-management-svc",
          severity: "INFO",
          deltaData: make,
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: "DOMAIN",
        })
        .catch((err) => console.error("Audit log failed", err));
      return this.makeResponse(make);
    } catch (error) {
      this.logger.error({ action: "CREATE_MAKE_ERROR", error });
      await this.auditHelper
        .log({
          entityTypeId: "motorMake",
          actionDesc: "CREATE",
          sourceService: "master-management-svc",
          severity: "ERROR",
          metadata: {
            error: error.message,
            stack: error.stack,
            name: dto.name,
          },
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: "DOMAIN",
        })
        .catch((err) => console.error("Audit log failed", err));
      throw error;
    }
  }

  async getMake(id: string, meta?: any) {
    try {
      const make = await this.repo.findActiveById<MotorMake>(
        "motorMake",
        id,
        undefined,
        { motorCategory: true },
      );

      if (!make) {
        this.logger.warn({
          action: "GET_MAKE_NOT_FOUND",
          id,
          message: ResponseMessages.MAKE.NOT_FOUND,
        });
        return ResponseFactory.notFound(ResponseMessages.MAKE.NOT_FOUND);
      }
      this.logger.info({
        action: "GET_MAKE_SUCCESS",
        id: make.id,
        name: make.name,
      });
      if (meta?.authorization) {
        await this.auditHelper
          .log({
            entityTypeId: "motorMake",
            actionDesc: "VIEW",
            entityId: make.id,
            sourceService: "master-management-svc",
            severity: "INFO",
            deltaData: make,
            requestId: meta?.requestId,
            correlationId: meta?.correlationId,
            ipAddress: meta?.ipAddress,
            userAgent: meta?.userAgent,
            performedByName: meta?.username,
            performedBy: meta?.createdBy,
            eventCategory: "DOMAIN",
          })
          .catch((err) => console.error("Audit log failed", err));
      }
      return this.makeResponse(make);
    } catch (error) {
      this.logger.error({
        action: "GET_MAKE_ERROR",
        id,
        message: error.message,
        stack: error.stack,
      });
      if (meta?.authorization) {
        await this.auditHelper
          .log({
            entityTypeId: "motorMake",
            actionDesc: "VIEW",
            entityId: id,
            sourceService: "master-management-svc",
            severity: "ERROR",
            metadata: { error: error.message, stack: error.stack },
            requestId: meta?.requestId,
            correlationId: meta?.correlationId,
            ipAddress: meta?.ipAddress,
            userAgent: meta?.userAgent,
            performedByName: meta?.username,
            performedBy: meta?.createdBy,
            eventCategory: "DOMAIN",
          })
          .catch((err) => console.error("Audit log failed", err));
      }
      throw error;
    }
  }

  async updateMake(dto: { id: string } & UpdateMakeDto, meta?: any) {
    const { id, ...updateData } = dto;
    try {
      const existingMake = await this.repo.findFirst<MotorMake>("motorMake", {
        id: dto.id,
        isDeleted: false,
      });

      if (!existingMake) {
        this.logger.warn({
          action: "UPDATE_MAKE_NOT_FOUND",
          id,
          message: ResponseMessages.MAKE.NOT_FOUND,
        });
        return ResponseFactory.notFound(ResponseMessages.MAKE.NOT_FOUND);
      }

      // Check if name is being changed and if new name already exists
      if (dto.name && dto.name !== existingMake.name) {
        const duplicateMake = await this.repo.findFirst<MotorMake>(
          "motorMake",
          {
            name: dto.name,
            isDeleted: false,
          },
        );

        if (duplicateMake && duplicateMake.id !== dto.id) {
          this.logger.warn({
            action: "UPDATE_MAKE_DUPLICATE",
            message: `Make with name '${updateData.name}' already exists`,
            name: updateData.name,
          });
          return ResponseFactory.conflict(ResponseMessages.MAKE.ALREADY_EXISTS);
        }
      }

      const updatedMake = await this.repo.update<MotorMake, UpdateMakeDto>(
        "motorMake",
        { id: dto.id },
        {
          name: dto.name ?? existingMake.name,
          logo: dto.logo ?? existingMake.logo,
          isActive: dto.isActive ?? existingMake.isActive,
          updatedAt: new Date(),
        },
      );

      this.logger.info({
        action: "UPDATE_MAKE_SUCCESS",
        id: updatedMake.id,
        name: updatedMake.name,
      });
      await this.auditHelper
        .log({
          entityTypeId: "motorMake",
          actionDesc: "UPDATE",
          entityId: updatedMake.id,
          sourceService: "master-management-svc",
          severity: "INFO",
          fullBeforeData: existingMake,
          fullAfterData: updatedMake,
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: "DOMAIN",
        })
        .catch((err) => console.error("Audit log failed", err));
      return this.makeResponse(updatedMake);
    } catch (error) {
      this.logger.error({
        action: "UPDATE_MAKE_ERROR",
        id,
        message: error.message,
        stack: error.stack,
      });
      await this.auditHelper
        .log({
          entityTypeId: "motorMake",
          actionDesc: "UPDATE",
          entityId: id,
          sourceService: "master-management-svc",
          severity: "ERROR",
          metadata: { error: error.message, stack: error.stack },
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: "DOMAIN",
        })
        .catch((err) => console.error("Audit log failed", err));
      throw error;
    }
  }

  async listMakes(payload: {
    page?: number;
    limit?: number;
    filters?: Record<string, any>;
    sortBy?: string;
    sortOrder?: "asc" | "desc";
    searchTerm?: string;
    dropdown?: boolean;
  }) {
    try {
      const {
        page = 1,
        limit = 10,
        filters = {},
        sortBy = "createdAt",
        sortOrder = "desc",
        searchTerm,
        dropdown = false,
      } = payload;

      const where: Record<string, any> = { isDeleted: false };
      if (filters.isActive === false || filters.isActive === "false") {
        where.isActive = false;
      } else if (filters.isActive === "all" || filters.all === true || filters.all === "true") {
        // Return both active and inactive
      } else {
        // Default to active only
        where.isActive = true;
      }

      if (filters.createdBy) where.createdBy = filters.createdBy;
      if (filters.updatedBy) where.updatedBy = filters.updatedBy;
      if (filters.motorCategoryId) {
        where.motorCategoryId = filters.motorCategoryId;
      }


      const queryOptions = buildQueryOptions({
        entityName: "motorMake",
        filters: where,
        searchTerm,
        sortBy,
        sortOrder,
        page,
        limit,
        dropdown,
        deletedField: "isDeleted",
      });

      const { dropdown: _unused, ...repoQuery } = queryOptions;

      const select = dropdown
        ? repoQuery.select 
        : {
            id: true,
            name: true,
            logo: true,
            motorCategoryId: true,
            isActive: true,
            createdAt: true,
            updatedAt: true,
            motorCategory: {
              select: {
                id: true,
                keyName: true,
              },
            },
          };

      const [items, totalItems] = await this.repo.runInTransaction(async () => [
        await this.repo.findAll<MotorMake>("motorMake", {
          where: repoQuery.where,
          skip: repoQuery.skip,
          take: repoQuery.take,
          orderBy: repoQuery.orderBy,
          select: select,
        }),
        await this.repo.count<MotorMake>("motorMake", repoQuery.where),
      ]);

      const totalPages = Math.ceil(totalItems / limit);
      const responseItems = items.map((item) => this.makeResponse(item));

      return {
        items: responseItems,
        totalItems,
        totalPages,
        currentPage: page,
        limit,
      };
    } catch (error) {
      this.logger.error(
        {
          action: "LIST_MAKE_ERROR",
          error: error.message,
          stack: error.stack,
        },
        "Error occurred while listing makes",
      );

      throw error;
    }
  }

  async deleteMake(
    ids: string[] | string,
    meta?: any,
  ): Promise<{ message: string; deletedIds: string[] }> {
    try {
      const idArray = Array.isArray(ids)
        ? ids.filter(Boolean)
        : ids
            .split(",")
            .map((id) => id.trim())
            .filter(Boolean);

      const existingMakes = await this.repo.findAll<MotorMake>("motorMake", {
        where: {
          id: { in: idArray },
          isDeleted: false,
        },
      });

      if (!existingMakes.length) {
        throw new RpcException({
          code: status.NOT_FOUND,
          message: `No active makes found for the given IDs.`,
        });
      }

      const foundIds = existingMakes.map((m) => m.id);
      const notFoundIds = idArray.filter((id) => !foundIds.includes(id));

      if (notFoundIds.length > 0) {
        this.logger.warn(
          { action: "DELETE_MAKE_NOT_FOUND", ids: notFoundIds },
          `Make(s) not found or already deleted`,
        );
        return ResponseFactory.notFound(
          `Makes with IDs ${notFoundIds.join(", ")} not found or already deleted.`,
        );
      }

      // for (const make of existingMakes) {
      //   try {
      //     if (make.logo) {
      //       this.logger.info(`Deleting logo for make ${make.id}: ${make.logo}`);

      //       await this.fileUploadService.deleteFile('make', make.logo).catch((error) => {
      //         this.logger.warn(
      //           `Failed to delete logo for make ${make.id}: ${error.message}`
      //         );
      //       });
      //     }

      //     await this.repo.update<MotorMake, Partial<MotorMake>>(
      //       'motorMake',
      //       { id: make.id },
      //       {
      //         isDeleted: true,
      //         isActive: false,
      //       }
      //     );

      //     this.logger.info(
      //       { action: 'DELETE_MAKE_SUCCESS', ids: foundIds },
      //       'Make(s) marked as deleted successfully',
      //     );
      //     await this.auditHelper.log({
      //       entityTypeId: 'motorMake',
      //       entityId: foundIds.join(','),
      //       actionDesc: 'DELETE',
      //       sourceService: 'master-management-svc',
      //       severity: 'INFO',
      //       deltaData: { deletedIds: foundIds },
      //       requestId: meta?.requestId,
      //       correlationId: meta?.correlationId,
      //       ipAddress: meta?.ipAddress,
      //       userAgent: meta?.userAgent,
      //       performedByName: meta?.username,
      //       performedBy: meta?.createdBy,
      //       eventCategory: 'DOMAIN',
      //     }).catch(err => console.error('Audit log failed', err));
      //   } catch (error) {
      //     this.logger.error(
      //       `Error deleting make ${make.id}: ${error.message}`,
      //       error.stack
      //     );
      //   }
      // }
      await this.repo.updateMany(
        "motorMake",
        { id: { in: foundIds } },
        {
          isDeleted: true,
          deletedAt: new Date(),
          deletedBy: meta?.createdBy,
        },
      );
      return {
        message: `Successfully deleted ${foundIds.length} make(s).`,
        deletedIds: foundIds,
      };
    } catch (error) {
      this.logger.error(
        {
          action: "DELETE_MAKE_ERROR",
          error: error.message,
          stack: error.stack,
        },
        "Error occurred while deleting insurer",
      );
      await this.auditHelper
        .log({
          entityTypeId: "motorMake",
          entityId: Array.isArray(ids) ? ids.join(",") : ids,
          actionDesc: "DELETE",
          sourceService: "master-management-svc",
          severity: "ERROR",
          metadata: { error: error.message, stack: error.stack },
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: "DOMAIN",
        })
        .catch((err) => console.error("Audit log failed", err));
      throw error;
    }
  }

  private modelResponse(item) {
    return {
      id: item?.id,
      name: item?.name,
      motorCategoryId: item?.motorCategoryId,
      motorMakeId: item?.motorMakeId,
      isActive: item?.isActive,
      createdAt: item?.createdAt,
      updatedAt: item?.updatedAt,
      make: item?.make
        ? {
            id: item?.make?.id,
            name: item?.make?.name,
          }
        : null,
      motorCategory: item?.motorCategory
        ? {
            id: item?.motorCategory?.id,
            keyName: item?.motorCategory?.keyName,
          }
        : null,
    };
  }

  async createModel(payload: { meta?: any } & CreateModelDto) {
    const { meta, ...dto } = payload;
    try {
      const make = await this.repo.findFirst("motorMake", {
        id: dto.motorMakeId,
        isDeleted: false,
      });
      if (!make) {
        this.logger.warn({
          action: "CREATE_MODEL_MAKE_NOT_FOUND",
          message: ResponseMessages.MAKE.NOT_FOUND,
          motorMakeId: dto.motorMakeId,
        });
        return ResponseFactory.notFound(ResponseMessages.MAKE.NOT_FOUND);
      }

      const category = await this.repo.findFirst("generalKeyValueStore", {
        id: dto.motorCategoryId,
        isDeleted: false,
      });
      if (!category) {
        this.logger.warn({
          action: "CREATE_MODEL_CATEGORY_NOT_FOUND",
          message: ResponseMessages.CATEGORY.NOT_FOUND,
          motorCategoryId: dto.motorCategoryId,
        });
        return ResponseFactory.notFound(ResponseMessages.CATEGORY.NOT_FOUND);
      }

      const existingModel = await this.repo.findFirst("motorModel", {
        name: dto.name,
        motorMakeId: dto.motorMakeId,
        isDeleted: false,
      });
      if (existingModel) {
        this.logger.warn({
          action: "CREATE_MODEL_DUPLICATE",
          message: ResponseMessages.MODEL.ALREADY_EXISTS,
          name: dto.name,
          motorMakeId: dto.motorMakeId,
        });
        return ResponseFactory.conflict(ResponseMessages.MODEL.ALREADY_EXISTS);
      }

      const model = await this.repo.create<MotorModel, Partial<MotorModel>>(
        "motorModel",
        {
          name: dto.name,
          motorCategoryId: dto.motorCategoryId,
          motorMakeId: dto.motorMakeId,
          isActive: dto.isActive ?? true,
        },
      );
      this.logger.info({
        action: "CREATE_MODEL_SUCCESS",
        id: model.id,
        name: model.name,
        motorMakeId: model.motorMakeId,
      });

      await this.auditHelper
        .log({
          entityTypeId: "motorModel",
          actionDesc: "CREATE",
          entityId: model.id,
          sourceService: "master-management-svc",
          severity: "INFO",
          deltaData: model,
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: "DOMAIN",
        })
        .catch((err) => console.error("Audit log failed", err));
      return this.makeResponse(model);
    } catch (error) {
      this.logger.error(
        {
          action: "CREATE_MODEL_ERROR",
          error: error.message,
          stack: error.stack,
        },
        "Error occurred while deleting insurer",
      );
      await this.auditHelper
        .log({
          entityTypeId: "motorModel",
          actionDesc: "CREATE",
          sourceService: "master-management-svc",
          severity: "ERROR",
          metadata: { error: error.message, stack: error.stack },
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: "DOMAIN",
        })
        .catch((err) => console.error("Audit log failed", err));
      throw error;
    }
  }

  async getModel(id: string, meta?: any) {
    try {
      const model = await this.repo.getModel("motorModel").findFirst({
        where: { id, isDeleted: false },
        include: {
          make: true,
          motorCategory: true,
        },
      });

      if (!model) {
        this.logger.warn({ action: "GET_MODEL_NOT_FOUND", id });
        return ResponseFactory.notFound(ResponseMessages.MODEL.NOT_FOUND);
      }
      this.logger.info({
        action: "GET_MODEL_SUCCESS",
        id: model.id,
        name: model.name,
      });
      if (meta?.authorization) {
        await this.auditHelper
          .log({
            entityTypeId: "motorModel",
            actionDesc: "VIEW",
            entityId: model.id,
            sourceService: "master-management-svc",
            severity: "INFO",
            deltaData: model,
            requestId: meta?.requestId,
            correlationId: meta?.correlationId,
            ipAddress: meta?.ipAddress,
            userAgent: meta?.userAgent,
            performedByName: meta?.username,
            performedBy: meta?.createdBy,
            eventCategory: "DOMAIN",
          })
          .catch((err) => console.error("Audit log failed", err));
      }
      return this.modelResponse(model);
    } catch (error) {
      this.logger.error({
        action: "GET_MODEL_ERROR",
        message: error.message,
        stack: error.stack,
        id,
        user: meta?.userId,
      });
      if (meta?.authorization) {
        await this.auditHelper
          .log({
            entityTypeId: "motormodel",
            actionDesc: "VIEW",
            entityId: id,
            sourceService: "master-management-svc",
            severity: "ERROR",
            metadata: { error: error.message, stack: error.stack },
            requestId: meta?.requestId,
            correlationId: meta?.correlationId,
            ipAddress: meta?.ipAddress,
            userAgent: meta?.userAgent,
            performedByName: meta?.username,
            performedBy: meta?.createdBy,
            eventCategory: "DOMAIN",
          })
          .catch((err) => console.error("Audit log failed", err));
      }
      throw error;
    }
  }

  async updateModel(dto: { id: string } & UpdateModelDto, meta?: any) {
    const { id, ...updateData } = dto;
    try {
      const existingModel = await this.repo.findFirst<VehicleModel>(
        "motorModel",
        { id: dto.id, isDeleted: false },
        { id: true, motorMakeId: true, name: true },
      );

      if (!existingModel) {
        this.logger.warn({ action: "UPDATE_MODEL_NOT_FOUND", id });

        return ResponseFactory.notFound(ResponseMessages.MODEL.NOT_FOUND);
      }

      if (dto.motorMakeId) {
        const make = await this.repo.findFirst("motorMake", {
          id: dto.motorMakeId,
          isDeleted: false,
        });
        if (!make) {
          this.logger.warn({
            action: "UPDATE_MODEL_MAKE_NOT_FOUND",
            makeId: dto.motorMakeId,
          });
          return ResponseFactory.notFound(ResponseMessages.MAKE.NOT_FOUND);
        }
      }

      if (dto.motorCategoryId) {
        const category = await this.repo.findFirst("generalKeyValueStore", {
          id: dto.motorCategoryId,
          isDeleted: false,
        });
        if (!category) {
          this.logger.warn({
            action: "UPDATE_MODEL_CATEGORY_NOT_FOUND",
            categoryId: dto.motorCategoryId,
          });

          return ResponseFactory.notFound(ResponseMessages.CATEGORY.NOT_FOUND);
        }
      }
      if (dto.name) {
        const duplicateModel = await this.repo.findFirst("motorModel", {
          name: dto.name,
          motorMakeId: dto.motorMakeId ?? existingModel.motorMakeId,
          isDeleted: false,
          NOT: { id: dto.id },
        });
        if (duplicateModel) {
          this.logger.warn({
            action: "UPDATE_MODEL_DUPLICATE",
            name: dto.name,
          });
          return ResponseFactory.conflict(
            ResponseMessages.MODEL.ALREADY_EXISTS,
          );
        }
      }

      const updateData: any = {
        ...(dto.name && { name: dto.name }),
        ...(dto.motorCategoryId && { motorCategoryId: dto.motorCategoryId }),
        ...(dto.motorMakeId && { motorMakeId: dto.motorMakeId }),
        ...(dto.isActive !== undefined && { isActive: dto.isActive }),
        updatedAt: new Date(),
        updatedBy: meta?.createdBy,
      };

      const updatedModel = await this.repo.update(
        "motorModel",
        { id: dto.id },
        updateData,
      );
      this.logger.info({ action: "UPDATE_MODEL_SUCCESS", id });
      await this.auditHelper
        .log({
          entityTypeId: "motorModel",
          actionDesc: "UPDATE",
          entityId: updatedModel.id,
          sourceService: "master-management-svc",
          severity: "INFO",
          fullBeforeData: existingModel,
          fullAfterData: updatedModel,
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: "DOMAIN",
        })
        .catch((err) => console.error("Audit log failed", err));
      return this.modelResponse(updatedModel);
    } catch (error) {
      this.logger.error({
        action: "UPDATE_MODEL_ERROR",
        message: error.message,
        stack: error.stack,
        id,
      });

      await this.auditHelper
        .log({
          entityTypeId: "motorModel",
          actionDesc: "UPDATE",
          entityId: id,
          sourceService: "master-management-svc",
          severity: "ERROR",
          metadata: { error: error.message, stack: error.stack },
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: "DOMAIN",
        })
        .catch((err) => console.error("Audit log failed", err));

      throw error;
    }
  }

  async listModels(payload: {
    page?: number;
    limit?: number;
    filters?: Record<string, any>;
    sortBy?: string;
    sortOrder?: "asc" | "desc";
    searchTerm?: string;
    dropdown?: boolean;
  }) {
    try {
      const {
        page = 1,
        limit = 10,
        filters = {},
        sortBy = "createdAt",
        sortOrder = "desc",
        searchTerm,
        dropdown = false,
      } = payload;

      const where: Record<string, any> = { isDeleted: false };

      // --- Filters ---
      if (filters.isActive === false || filters.isActive === "false") {
        where.isActive = false;
      } else if (filters.isActive === "all" || filters.all === true || filters.all === "true") {
        // Return both active and inactive
      } else {
        // Default to active only
        where.isActive = true;
      }

      if (filters.createdBy) where.createdBy = filters.createdBy;
      if (filters.updatedBy) where.updatedBy = filters.updatedBy;
      if (filters.motorCategoryId)
        where.motorCategoryId = filters.motorCategoryId;
      if (filters.motorMakeId) where.motorMakeId = filters.motorMakeId;

      // --- Query Options ---
      const queryOptions = buildQueryOptions({
        entityName: "motorModel",
        filters: where,
        searchTerm,
        sortBy,
        sortOrder,
        page,
        limit,
        dropdown,
        deletedField: "isDeleted",
      });

      const { dropdown: _unused, ...repoQuery } = queryOptions;

      // --- Select Fields ---
      let selectSafe: Record<string, any> | undefined;

      if (dropdown) {
        // Minimal fields for dropdown
        selectSafe = { id: true, name: true };
      } else {
        // Include associations when not in dropdown mode
        selectSafe = {
          id: true,
          name: true,
          isActive: true,
          motorMakeId: true,
          motorCategoryId: true,
          createdBy: true,
          updatedBy: true,
          createdAt: true,
          updatedAt: true,
          make: { select: { id: true, name: true } },
          motorCategory: { select: { id: true, keyName: true } },
        };
      }

      // --- Fetch Data ---
      const [items, totalItems] = await this.repo.runInTransaction(async () => [
        await this.repo.findAll("motorModel", {
          where: repoQuery.where,
          skip: repoQuery.skip,
          take: repoQuery.take,
          orderBy: repoQuery.orderBy,
          select: selectSafe,
        }),
        await this.repo.count("motorModel", repoQuery.where),
      ]);
      const responseItems = dropdown
        ? items
        : items.map((i) => this.modelResponse(i));

      const totalPages = limit > 0 ? Math.ceil(totalItems / limit) : 1;

      return {
        items: responseItems,
        totalItems,
        totalPages,
        currentPage: page,
        limit,
      };
    } catch (error) {
      this.logger.error(
        {
          action: "LIST_MODEL_ERROR",
          error: error.message,
          stack: error.stack,
        },
        "Error occurred while listing models",
      );

      throw error;
    }
  }

  async deleteModel(ids: string[] | string, meta?: any) {
    try {
      const idArray = Array.isArray(ids)
        ? ids.filter(Boolean)
        : ids
            .split(",")
            .map((id) => id.trim())
            .filter(Boolean);
      const existingModels = await this.repo.findAll<MotorModel>("motorModel", {
        where: {
          id: { in: idArray },
          isDeleted: false,
        },
      });
      if (!existingModels.length) {
        throw new RpcException({
          code: status.NOT_FOUND,
          message: `No active models found for the given IDs.`,
        });
      }

      const foundIds = existingModels.map((m) => m.id);
      const notFoundIds = idArray.filter((id) => !foundIds.includes(id));

      if (notFoundIds.length > 0) {
        this.logger.warn(
          { action: "DELETE_MODEL_TYPE_NOT_FOUND", ids: notFoundIds },
          `Model (s) not found or already deleted`,
        );
        return ResponseFactory.notFound(
          `Model with ID(s) ${notFoundIds.join(", ")} not found or already deleted`,
        );
      }

      await this.repo.updateMany(
        "motorModel",
        { id: { in: foundIds } },
        {
          isDeleted: true,
          deletedAt: new Date(),
          deletedBy: meta?.createdBy,
        },
      );
      this.logger.info(
        { action: "DELETE_MODEL_SUCCESS", ids: foundIds },
        "Model(s) marked as deleted successfully",
      );
      await this.auditHelper
        .log({
          entityTypeId: "motorModel",
          entityId: foundIds.join(","),
          actionDesc: "DELETE",
          sourceService: "master-management-svc",
          severity: "INFO",
          deltaData: { deletedIds: foundIds },
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: "DOMAIN",
        })
        .catch((err) => console.error("Audit log failed", err));
    } catch (error) {
      this.logger.error(
        {
          action: "DELETE_MODEL_ERROR",
          error: error.message,
          stack: error.stack,
        },
        "Error occurred while deleting insurer",
      );
      await this.auditHelper
        .log({
          entityTypeId: "motorModel",
          actionDesc: "DELETE",
          sourceService: "master-management-svc",
          severity: "ERROR",
          metadata: { error: error.message, stack: error.stack },
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: "DOMAIN",
        })
        .catch((err) => console.error("Audit log failed", err));
      throw error;
    }
  }

  private variantResponse(item) {
    return {
      id: item?.id,
      name: item?.name,
      motorCategoryId: item?.motorCategoryId,
      motorModelId: item?.motorModelId,
      normalizedMmv: item?.normalizedMmv,
      fuelTypeId: item?.fuelTypeId,
      bodyTypeId: item?.bodyTypeId,
      bodyStyleId: item?.bodyStyleId,
      engineCapacity: item?.engineCapacity,
      seatCapacity: item?.seatCapacity,
      carryingCapacity: item?.carryingCapacity,
      iibCode: item?.iibCode,
      wheels: item?.wheels,
      launchYear: item?.launchYear,
      isActive: item?.isActive,
      createdAt: item?.createdAt,
      updatedAt: item?.updatedAt,
      fuelType: item?.fuelType
        ? {
            id: item?.fuelType?.id,
            keyName: item?.fuelType?.keyName,
          }
        : null,
      bodyType: item?.bodyType
        ? {
            id: item?.bodyType?.id,
            name: item?.bodyType?.name,
          }
        : null,
      bodyStyle: item?.bodyStyle
        ? {
            id: item?.bodyStyle?.id,
            name: item?.bodyStyle?.name,
          }
        : null,
      motorModel: item?.model
        ? {
            id: item?.model?.id,
            name: item?.model?.name,
            makeId: item?.model?.motorMakeId,
            make: item?.model?.make
              ? {
                  id: item?.model?.make?.id,
                  name: item?.model?.make?.name,
                }
              : null,
          }
        : null,
      motorCategory: item?.motorCategory
        ? {
            id: item?.motorCategory?.id,
            keyName: item?.motorCategory?.keyName,
          }
        : null,
    };
  }

  private normalizeForSearch(s: string): string {
    return (s || "")
      .toLowerCase()
      .replace(/[^a-z0-9 ]/g, "")
      .replace(/\s+/g, " ")
      .trim();
  }

  async createVariant(payload: { meta?: any } & CreateVariantDto) {
    const { meta, ...dto } = payload;
    try {
      const motorModel = await this.prisma.motorModel.findFirst({
        where: {
          id: dto.motorModelId,
          isDeleted: false,
        },
        include: {
          make: true,
        },
      });

      if (!motorModel) {
        this.logger.warn({
          action: "CREATE_VARIANT_MODEL_NOT_FOUND",
          modelId: dto.motorModelId,
        });

        return ResponseFactory.notFound(ResponseMessages.MODEL.NOT_FOUND);
      }

      const motorCategory = await this.repo.findFirst("generalKeyValueStore", {
        id: dto.motorCategoryId,
        isDeleted: false,
      });
      if (!motorCategory) {
        this.logger.warn({
          action: "CREATE_VARIANT_CATEGORY_NOT_FOUND",
          categoryId: dto.motorCategoryId,
        });
        return ResponseFactory.notFound(ResponseMessages.CATEGORY.NOT_FOUND);
      }

      const fuelType = await this.repo.findFirst("motorKeyValueStore", {
        id: dto.fuelTypeId,
        isDeleted: false,
      });
      if (!fuelType) {
        this.logger.warn({
          action: "CREATE_VARIANT_FUEL_TYPE_NOT_FOUND",
          fuelTypeId: dto.fuelTypeId,
        });
        return ResponseFactory.notFound(ResponseMessages.FUEL_TYPE.NOT_FOUND);
      }

      const bodyType = await this.repo.findFirst("motorBodyType", {
        id: dto.bodyTypeId,
        isDeleted: false,
      });
      if (!bodyType) {
        this.logger.warn({
          action: "CREATE_VARIANT_BODY_TYPE_NOT_FOUND",
          bodyTypeId: dto.bodyTypeId,
        });
        return ResponseFactory.notFound(ResponseMessages.BODY_TYPE.NOT_FOUND);
      }

      let bodyStyle: any = null;
      if (dto.bodyStyleId) {
        bodyStyle = await this.repo.findFirst("motorBodyStyle", {
          id: dto.bodyStyleId,
          isDeleted: false,
        });
        if (!bodyStyle) {
          this.logger.warn({
            action: "CREATE_VARIANT_BODY_STYLE_NOT_FOUND",
            bodyStyleId: dto.bodyStyleId,
          });
          return ResponseFactory.notFound("bodystyle not found");
        }
      }

      // Check if the variant already exists
      const existingVariant = await this.repo.findFirst("motorVariant", {
        name: dto.name,
        motorModelId: dto.motorModelId,
        isDeleted: false,
      });

      if (existingVariant) {
        this.logger.warn({
          action: "CREATE_VARIANT_DUPLICATE",
          name: dto.name,
        });
        return ResponseFactory.conflict(
          ResponseMessages.VARIANT.ALREADY_EXISTS,
        ); // 409
      }

      // Generate normalized MMV
      const makeName = motorModel.make?.name || "";
      const modelName = motorModel.name;
      const rawMmv = [makeName, modelName, dto.name, bodyStyle?.name]
        .filter(Boolean)
        .join(" ");

      const normalizedMmv = this.normalizeForSearch(rawMmv);
      const variantData: any = {
        name: dto.name,
        launchYear: dto.launchYear,
        motorCategoryId: dto.motorCategoryId,
        motorModelId: motorModel.id,
        normalizedMmv,
        fuelTypeId: dto.fuelTypeId,
        bodyTypeId: dto.bodyTypeId,
        bodyStyleId: dto.bodyStyleId,
        engineCapacity: dto.engineCapacity,
        seatCapacity: dto.seatCapacity,
        carryingCapacity: dto.carryingCapacity,
        iibCode: dto.iibCode,
        wheels: dto.wheels,
        isActive: dto.isActive ?? true,
        createdBy: meta?.createdBy,
      };

      const createdVariant = await this.repo.create<
        VehicleVariant,
        typeof variantData
      >("motorVariant", variantData);
      this.logger.info({
        action: "CREATE_VARIANT_SUCCESS",
        id: createdVariant.id,
      });
      await this.auditHelper
        .log({
          entityTypeId: "motorVariant",
          actionDesc: "CREATE",
          entityId: createdVariant.id,
          sourceService: "master-management-svc",
          severity: "INFO",
          deltaData: createdVariant,
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: "DOMAIN",
        })
        .catch((err) => console.error("Audit log failed", err));
      return this.variantResponse(createdVariant);
    } catch (error) {
      this.logger.error({
        action: "CREATE_VARIANT_ERROR",
        error: error.message,
        stack: error.stack,
      });
      await this.auditHelper
        .log({
          entityTypeId: "motorVariant",
          actionDesc: "CREATE",
          sourceService: "master-management-svc",
          severity: "ERROR",
          metadata: {
            error: error.message,
            stack: error.stack,
            name: dto.name,
          },
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: "DOMAIN",
        })
        .catch((err) => console.error("Audit log failed", err));
      throw error;
    }
  }

  async getVariant(id: string, meta?: any) {
    try {
      const variant = await this.repo.getModel("motorVariant").findFirst({
        where: { id, isDeleted: false },
        include: {
          model: {
            include: {
              make: true,
            },
          },
          motorCategory: true,
          fuelType: true,
          bodyType: true,
          bodyStyle: true,
        },
      });

      if (!variant) {
        this.logger.warn({ action: "GET_VARIANT_NOT_FOUND", id });
        return ResponseFactory.notFound(`Variant with ID '${id}' not found`);
      }

      const response = this.variantResponse(variant);
      this.logger.info({ action: "GET_VARIANT_SUCCESS", id });
      if (meta?.authorization) {
        await this.auditHelper
          .log({
            entityTypeId: "motorVariant",
            actionDesc: "VIEW",
            entityId: variant.id,
            sourceService: "master-management-svc",
            severity: "INFO",
            deltaData: response,
            requestId: meta?.requestId,
            correlationId: meta?.correlationId,
            ipAddress: meta?.ipAddress,
            userAgent: meta?.userAgent,
            performedByName: meta?.username,
            performedBy: meta?.createdBy,
            eventCategory: "DOMAIN",
          })
          .catch((err) => console.error("Audit log failed", err));
      }
      return response;
    } catch (error) {
      this.logger.error({
        action: "GET_VARIANT_ERROR",
        error: error.message,
        stack: error.stack,
      });
      if (meta?.authorization) {
        await this.auditHelper
          .log({
            entityTypeId: "motorVariant",
            actionDesc: "VIEW",
            sourceService: "master-management-svc",
            severity: "ERROR",
            metadata: { error: error.message, stack: error.stack },
            requestId: meta?.requestId,
            correlationId: meta?.correlationId,
            ipAddress: meta?.ipAddress,
            userAgent: meta?.userAgent,
            performedByName: meta?.username,
            performedBy: meta?.createdBy,
            eventCategory: "DOMAIN",
          })
          .catch((err) => console.error("Audit log failed", err));
      }
      throw error;
    }
  }

  async updateVariant(dto: { id: string } & UpdateVariantDto, meta?: any) {
    try {
      // Fetch existing variant with model and make relations
      const existing = await this.prisma.motorVariant.findFirst({
        where: {
          id: dto.id,
          isDeleted: false,
        },
        include: {
          model: {
            include: {
              make: true,
            },
          },
        },
      });

      if (!existing) {
        this.logger.warn({ action: "UPDATE_VARIANT_NOT_FOUND", id: dto.id });

        return ResponseFactory.notFound(ResponseMessages.VARIANT.NOT_FOUND);
      }

      let motorModel = existing.model;
      let motorModelId = existing.motorModelId;

      // Validate and get new motorModel if provided
      if (dto.motorModelId && dto.motorModelId !== existing.motorModelId) {
        const newMotorModel = await this.prisma.motorModel.findFirst({
          where: {
            id: dto.motorModelId,
            isDeleted: false,
          },
          include: {
            make: true,
          },
        });

        if (!newMotorModel) {
          this.logger.warn({
            action: "UPDATE_VARIANT_MODEL_NOT_FOUND",
            modelId: dto.motorModelId,
          });

          return ResponseFactory.notFound(ResponseMessages.MODEL.NOT_FOUND);
        }

        motorModel = newMotorModel;
        motorModelId = dto.motorModelId;
      }

      // Validate motorCategory if provided
      if (dto.motorCategoryId) {
        const category = await this.repo.findFirst("generalKeyValueStore", {
          id: dto.motorCategoryId,
          isDeleted: false,
        });
        if (!category) {
          this.logger.warn({
            action: "UPDATE_VARIANT_CATEGORY_NOT_FOUND",
            categoryId: dto.motorCategoryId,
          });

          return ResponseFactory.notFound(ResponseMessages.CATEGORY.NOT_FOUND);
        }
      }

      // Validate fuelType if provided
      if (dto.fuelTypeId) {
        const fuel = await this.repo.findFirst("motorKeyValueStore", {
          id: dto.fuelTypeId,
          isDeleted: false,
        });
        if (!fuel) {
          this.logger.warn({
            action: "UPDATE_VARIANT_FUEL_TYPE_NOT_FOUND",
            fuelTypeId: dto.fuelTypeId,
          });

          return ResponseFactory.notFound(ResponseMessages.FUEL_TYPE.NOT_FOUND);
        }
      }

      // Check duplicate variant name under the same model if name is provided
      if (dto.name) {
        const duplicate = await this.repo.findFirst("motorVariant", {
          name: dto.name,
          motorModelId: motorModelId,
          isDeleted: false,
          NOT: { id: dto.id },
        });
        if (duplicate) {
          this.logger.warn({
            action: "UPDATE_VARIANT_DUPLICATE",
            name: dto.name,
          });

          return ResponseFactory.conflict(
            ResponseMessages.VARIANT.ALREADY_EXISTS,
          );
        }
      }

      // Generate normalized MMV (make + model + variant name)
      const makeName = motorModel.make?.name || "";
      const modelName = motorModel.name;
      const variantName = dto.name || existing.name;
      const rawMmv = `${makeName} ${modelName} ${variantName}`.trim();
      const normalizedMmv = this.normalizeForSearch(rawMmv);
      // Prepare update data
      const updateData: any = {
        ...(dto.name && { name: dto.name }),
        ...(dto.motorCategoryId && { motorCategoryId: dto.motorCategoryId }),
        ...(dto.motorModelId && { motorModelId: dto.motorModelId }),
        ...(dto.fuelTypeId && { fuelTypeId: dto.fuelTypeId }),
        ...(dto.bodyTypeId && { bodyTypeId: dto.bodyTypeId }),
        ...(dto.bodyStyleId && { bodyStyleId: dto.bodyStyleId }),
        ...(dto.engineCapacity !== undefined && {
          engineCapacity: dto.engineCapacity,
        }),
        ...(dto.seatCapacity !== undefined && {
          seatCapacity: dto.seatCapacity,
        }),
        ...(dto.carryingCapacity !== undefined && {
          carryingCapacity: dto.carryingCapacity,
        }),
        ...(dto.iibCode !== undefined && { iibCode: dto.iibCode }),
        ...(dto.wheels !== undefined && { wheels: dto.wheels }),
        ...(dto.launchYear !== undefined && { launchYear: dto.launchYear }),
        normalizedMmv: normalizedMmv, // Always update normalizedMmv with generated value
        ...(dto.isActive !== undefined && { isActive: dto.isActive }),
        updatedAt: new Date(),
        updatedBy: meta?.createdBy,
      };

      const updatedVariant = await this.repo.update(
        "motorVariant",
        { id: dto.id },
        updateData,
      );
      this.logger.info({ action: "UPDATE_VARIANT_SUCCESS", id: dto.id });
      await this.auditHelper
        .log({
          entityTypeId: "motorVariant",
          actionDesc: "UPDATE",
          entityId: dto.id,
          sourceService: "master-management-svc",
          severity: "INFO",
          fullBeforeData: existing,
          fullAfterData: updatedVariant,
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: "DOMAIN",
        })
        .catch((err) => console.error("Audit log failed", err));
      return this.variantResponse(updatedVariant);
    } catch (error) {
      this.logger.error({
        action: "UPDATE_VARIANT_ERROR",
        error: error.message,
        stack: error.stack,
      });
      await this.auditHelper
        .log({
          entityTypeId: "motorVariant",
          actionDesc: "UPDATE",
          sourceService: "master-management-svc",
          severity: "ERROR",
          metadata: { error: error.message, stack: error.stack, id: dto.id },
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: "DOMAIN",
        })
        .catch((err) => console.error("Audit log failed", err));

      throw error;
    }
  }

  async listVariants(payload: {
    page?: number;
    limit?: number;
    filters?: Record<string, any>;
    sortBy?: string;
    sortOrder?: "asc" | "desc";
    searchTerm?: string;
    dropdown?: boolean;
  }) {
    try {
      const {
        page = 1,
        limit = 10,
        filters = {},
        sortBy = "createdAt",
        sortOrder = "desc",
        searchTerm,
        dropdown = false,
      } = payload;

      const { motorModelId, motorCategoryId, fuelTypeId, ...otherFilters } =
        filters;
      const where: Record<string, any> = { ...otherFilters, isDeleted: false };

      if (filters.isActive === false || filters.isActive === "false") {
        where.isActive = false;
      } else if (filters.isActive === "all" || filters.all === true || filters.all === "true") {
        // Return both active and inactive
      } else {
        // Default to active only
        where.isActive = true;
      }

      if (motorModelId) where.motorModelId = motorModelId;
      if (motorCategoryId) where.motorCategoryId = motorCategoryId;
      if (fuelTypeId) where.fuelTypeId = fuelTypeId;

      const queryOptions = buildQueryOptions({
        entityName: "motorvariant",
        filters: where,
        searchTerm,
        sortBy,
        sortOrder,
        page,
        limit,
        dropdown,
        deletedField: "isDeleted",
      });

      const { where: repoWhere, orderBy, take, skip } = queryOptions;

      const includeRelations = {
        model: true,
        motorCategory: true,
        fuelType: true,
        bodyType: true,
        bodyStyle: true,
      };

      const prismaOptions: Record<string, any> = {
        where: repoWhere,
        orderBy,
        skip,
        take,
      };

      if (dropdown) {
        prismaOptions.select = { id: true, name: true };
      } else {
        prismaOptions.include = includeRelations;
      }

      const [items, totalItems] = await Promise.all([
        this.repo.getModel("motorVariant").findMany(prismaOptions),
        this.repo.count<VehicleVariant>("motorVariant", repoWhere),
      ]);
      if (!items.length) {
        return {
          items: [],
          totalItems: 0,
          totalPages: 0,
          currentPage: page,
          limit,
        };
      }

      const formattedItems = dropdown
        ? items
        : items.map((v) => this.variantResponse(v));
      return {
        items: formattedItems,
        totalItems,
        totalPages: limit > 0 ? Math.ceil(totalItems / limit) : 1,
        currentPage: page,
        limit,
      };
    } catch (error) {
      this.logger.error(
        {
          action: "LIST_VARIANT_ERROR",
          error: error.message,
          stack: error.stack,
        },
        "Error occurred while listing variant",
      );

      throw error;
    }
  }

  async deleteVariant(ids: string[] | string, meta?: any) {
    try {
      const idArray = Array.isArray(ids)
        ? ids.filter(Boolean)
        : ids
            .split(",")
            .map((id) => id.trim())
            .filter(Boolean);

      const existingVariants = await this.repo.findAll<VehicleVariant>(
        "motorVariant",
        {
          where: {
            id: { in: idArray },
            isDeleted: false,
          },
        },
      );

      if (!existingVariants.length) {
        throw new RpcException({
          code: status.NOT_FOUND,
          message: `No active variants found for the given IDs.`,
        });
      }

      const foundIds = existingVariants.map((v) => v.id);
      const notFoundIds = idArray.filter((id) => !foundIds.includes(id));

      if (notFoundIds.length > 0) {
        this.logger.warn(
          { action: "DELETE_VARIANT_TYPE_NOT_FOUND", ids: notFoundIds },
          `Variant(s) not found or already deleted`,
        );
        return ResponseFactory.notFound(
          `Variant (s) with ID(s) ${notFoundIds.join(", ")} not found or already deleted`,
        );
      }

      // Soft delete each variant

      await this.repo.updateMany(
        "motorVariant",
        { id: { in: foundIds } },
        {
          isDeleted: true,
          deletedAt: new Date(),
          deletedBy: meta?.createdBy,
        },
      );
      this.logger.info(
        { action: "DELETE_VARIANT_SUCCESS", ids: foundIds },
        "Variant(s) marked as deleted successfully",
      );
      await this.auditHelper
        .log({
          entityTypeId: "motorVariant",
          entityId: foundIds.join(","),
          actionDesc: "DELETE",
          sourceService: "master-management-svc",
          severity: "INFO",
          deltaData: { deletedIds: foundIds },
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: "DOMAIN",
        })
        .catch((err) => console.error("Audit log failed", err));
    } catch (error) {
      this.logger.error(
        {
          action: "DELETE_VARIANT_ERROR",
          error: error.message,
          stack: error.stack,
        },
        "Error occurred while deleting insurer",
      );
      await this.auditHelper
        .log({
          entityTypeId: "motorVariant",
          actionDesc: "DELETE",
          sourceService: "master-management-svc",
          severity: "ERROR",
          metadata: { error: error.message, stack: error.stack },
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: "DOMAIN",
        })
        .catch((err) => console.error("Audit log failed", err));
      throw error;
    }
  }

  async parseVehicle(query: string, topK = 1) {
    function normalizeForSearch(s: string): string {
      return (s || "")
        .toLowerCase()
        .replace(/[^a-z0-9 ]/g, "")
        .replace(/\s+/g, " ")
        .trim();
    }

    const normalized = normalizeForSearch(query);

    const sql = `
  SELECT 
    v.id AS variant_id, 
    md.id AS model_id,     
      mk.id AS make_id,
    v.name AS variant,
    md.name AS model, 
    mk.name AS make,
    similarity(v."normalized_mmv", $1) AS score
  FROM "motor_variant" v
  JOIN "motor_model" md ON md.id = v."motor_model_id"
  JOIN "motor_make" mk ON mk.id = md."motor_make_id"
  ORDER BY score DESC
  LIMIT $2;
`;
    const rows: any[] = await this.prisma.$queryRawUnsafe(
      sql,
      normalized,
      topK,
    );
    const mmvs = rows.map((r) => ({
      variantId: r.variant_id,
      modelId: r.model_id,
      makeId: r.make_id,
      make: r.make,
      model: r.model,
      variant: r.variant,
      confidence: parseFloat(r.score) || 0,
    }));
    return { mmvs: mmvs };
  }
}
