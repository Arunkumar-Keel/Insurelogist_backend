import { Inject, Injectable } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import {
  CreateInsurerKeyValueCategoryDto,
  UpdateInsurerKeyValueCategoryDto,
} from "../model/dtos/insurer-key-value-cat.dto";
import { AuditPublisher } from "@app/shared/audit-log/audit-publisher";
import type { Logger } from "pino";
import { RepositoryService } from "@app/shared/repositories/prisma.respository";
import { ResponseFactory } from "@app/shared";
import { DynamicGrpcValidationService } from "@app/shared/grpc/validation/dynamic-grpc-validation.service";
import { safe } from "@app/shared/utils/safe-execute";
@Injectable()
export class InsurerKeyValueCategoryService {
  private readonly repo: RepositoryService;

  constructor(
    private readonly prisma: PrismaService,
    private readonly grpcValidator: DynamicGrpcValidationService,
    private readonly auditHelper: AuditPublisher,
    @Inject("LOGGER") private readonly logger: Logger
  ) {
    this.repo = new RepositoryService(prisma);
  }

  async createCategory(
    payload: { meta?: any } & CreateInsurerKeyValueCategoryDto
  ) {
    const { meta, ...dto } = payload;

    try {
      const insurer = await this.grpcValidator.verify(
        "masters",
        "GetInsurer",
        { id: dto.gInsurerId },
        "insurer master",
        { returnData: true }
      );

      this.logger.debug(
        `Insurer validation successful: ${insurer?.companyName || "Unknown"}`
      );
      const newCategory = await this.prisma.$transaction(async (tx) => {
        const category = await tx.insurerKeyValueCategory.create({
          data: {
            gInsurerId: dto.gInsurerId,
            categoryName: dto.categoryName,
            code: dto.code,
            description: dto.description,
            isActive: dto.isActive ?? true,
            isDeleted: false,
            createdBy: dto.createdBy || "user001",
          },
        });

        if (dto.parentCategoryId) {
          this.logger.debug(
            { parentCategoryId: dto.parentCategoryId },
            "Validating parent relationship"
          );

          if (dto.parentCategoryId === category.id) {
            this.logger.warn(
              { id: category.id },
              "A category cannot be its own parent"
            );
            throw ResponseFactory.badRequest(
              "A category cannot be its own parent."
            );
          }

          const parentExists = await tx.insurerKeyValueCategory.findFirst({
            where: { id: dto.parentCategoryId, isDeleted: false },
          });

          if (!parentExists) {
            this.logger.warn(
              { parentCategoryId: dto.parentCategoryId },
              "Parent category not found"
            );
            throw ResponseFactory.notFound(
              `Parent category not found for ID ${dto.parentCategoryId}.`
            );
          }

          const result = await tx.$queryRawUnsafe<{ exists: boolean }[]>(`
          WITH RECURSIVE descendants AS (
            SELECT "child_category_id"
            FROM "motor_category_relation"
            WHERE "parent_category_id" = '${category.id}'
            UNION
            SELECT icr."child_category_id"
            FROM "motor_category_relation" icr
            INNER JOIN descendants d ON icr."parent_category_id" = d."child_category_id"
          )
          SELECT EXISTS (
            SELECT 1 FROM descendants WHERE "child_category_id" = '${dto.parentCategoryId}'
          ) AS "exists";
        `);

          if (result[0]?.exists) {
            this.logger.error(
              {
                categoryId: category.id,
                parentCategoryId: dto.parentCategoryId,
              },
              "Circular relationship detected"
            );
            throw ResponseFactory.badRequest(
              "Circular relationship detected. Parent cannot be a descendant of this category."
            );
          }

          await tx.insurerCategoryRelation.create({
            data: {
              childCategoryId: category.id,
              parentCategoryId: dto.parentCategoryId,
              isActive: true,
            },
          });
        }

        this.logger.info(
          {
            parentCategoryId: dto.parentCategoryId,
            childCategoryId: category.id,
          },
          "Parent-child relationship created"
        );

        return category;
      });

      this.logger.info(
        { categoryId: newCategory.id, categoryName: newCategory.categoryName },
        "Category created successfully"
      );

      await this.auditHelper
        .log({
          entityTypeId: 'insurerKeyValueCategory',
          entityId: newCategory.id,
          actionDesc: "CREATE",
          sourceService: "motor-insurance-svc",
          severity: "INFO",
          fullAfterData: newCategory,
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
        ...newCategory,
        gInsurerName: insurer?.companyName ?? null,
      };
    } catch (error: any) {
      this.logger.error(
        { action: "CREATE_CATEGORY_ERROR", error: error.message },
        "Failed to create category"
      );

      await this.auditHelper
        .log({
          entityTypeId: 'insurerKeyValueCategory',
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
        .catch((err) =>
          this.logger.error({ action: "AUDIT_LOG_FAILED", error: err.message })
        );

      throw error;
    }
  }

  async getCategory(id: string, meta?: any) {
    try {
      const category: any = await this.repo.findUnique(
        "insurerKeyValueCategory",
        {
          where: { id, isDeleted: false },
        }
      );

      if (!category) {
        this.logger.warn(`Category not found for ID: ${id}`);

        throw ResponseFactory.notFound(`Category with ID ${id} not found`);
      }
      this.logger.debug({ categoryId: id }, " Category record found");
      const [insurer] = await Promise.all([category.gInsurerId ? safe(this.grpcValidator
        .verify(
          "masters",
          "GetInsurer",
          { id: category.gInsurerId },
          "insurer master",
          { returnData: true }
        )) : null,
      ]);
      if (category.gInsurerId) {
        if (!insurer) {
          throw ResponseFactory.notFound(
            `Insurer not found for category ID ${id}`
          );
        }

        if (!insurer.companyName) {
          throw ResponseFactory.badRequest(
            `Invalid insurer configuration for category ID ${id}`
          );
        }
      }

      this.logger.info({ id, category }, " Successfully fetched category");
      if (meta?.authorization) {
        await this.auditHelper.log({
          entityTypeId: 'insurerKeyValueCategory',
          entityId: id,
          actionDesc: "VIEW",
          sourceService: "motor-insurance-svc",
          severity: "INFO",
          deltaData: category,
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
      return {
        ...category,
        gInsurerName: insurer?.companyName ?? null,
      };
    } catch (error) {
      this.logger.error(
        {
          action: "GET_INSURER_KEY_VALUE_CATEGORY_ERROR",
          financerId: id,
          error: error.message,
          stack: error.stack,
        },
        "Error fetching insurer key value category details"
      );
      if (meta?.authorization) {
        await this.auditHelper.log({
          entityTypeId: 'insurerKeyValueCategory',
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
          .catch((err) =>
            this.logger.error({ action: "AUDIT_LOG_FAILED", error: err.message })
          );
      }
      throw error;
    }
  }

  async updateCategory(
    dto: UpdateInsurerKeyValueCategoryDto & { id: string; meta?: any }
  ) {
    const { id, parentCategoryId, meta, ...updateData } = dto;
    try {
      const insurer = updateData.gInsurerId
        ? await this.grpcValidator
          .verify(
            "masters",
            "GetInsurer",
            { id: updateData.gInsurerId },
            "insurer master",
            { returnData: true }
          )
          .catch(() => null)
        : null;

      if (updateData.gInsurerId && !insurer) {
        this.logger.debug({ id }, "Fetching existing category from DB");

        throw ResponseFactory.notFound(
          `Insurer with ID ${updateData.gInsurerId} not found.`
        );
      }

      const updatedCategory = await this.prisma.$transaction(async (tx) => {
        const existingCategory = await tx.insurerKeyValueCategory.findFirst({
          where: { id, isDeleted: false },
        });
        if (!existingCategory) {
          this.logger.warn({ id }, "Category not found in DB");
          throw ResponseFactory.notFound(`Category with ID ${id} not found`);
        }

        if (parentCategoryId) {
          this.logger.debug(
            { id, parentCategoryId },
            "Validating parent category relationship"
          );

          if (parentCategoryId === id) {
            this.logger.warn({ id }, "Category attempted to be its own parent");

            throw ResponseFactory.badRequest(
              "A category cannot be its own parent."
            );
          }

          const parentExists = await tx.insurerKeyValueCategory.findFirst({
            where: { id: parentCategoryId, isDeleted: false },
          });
          if (!parentExists) {
            this.logger.warn({ parentCategoryId }, "Parent category not found");

            throw ResponseFactory.notFound(
              `Parent category not found for ID ${parentCategoryId}`
            );
          }

          const result = await tx.$queryRawUnsafe<{ exists: boolean }[]>(`
            WITH RECURSIVE descendants AS (
              SELECT "child_category_id"
              FROM "motor_category_relation"
              WHERE "parent_category_id" = '${id}'
              UNION
              SELECT icr."child_category_id"
              FROM "motor_category_relation" icr
              INNER JOIN descendants d ON icr."parent_category_id" = d."child_category_id"
            )
            SELECT EXISTS (
              SELECT 1 FROM descendants WHERE "child_category_id" = '${parentCategoryId}'
            ) AS "exists";
          `);

          if (result[0]?.exists) {
            this.logger.error(
              { id, parentCategoryId },
              "Circular relationship detected"
            );
            throw ResponseFactory.badRequest(
              "Circular relationship detected. The new parent is already a descendant of this category."
            );
          }

          const existingRelation = await tx.insurerCategoryRelation.findFirst({
            where: { childCategoryId: id, isActive: true },
          });

          if (existingRelation) {
            this.logger.info(
              { id, parentCategoryId },
              "Updating existing parent relation"
            );
            await tx.insurerCategoryRelation.update({
              where: { id: existingRelation.id },
              data: { parentCategoryId },
            });
          } else {
            this.logger.info(
              { id, parentCategoryId },
              "Creating new parent relation"
            );
            await tx.insurerCategoryRelation.create({
              data: {
                childCategoryId: id,
                parentCategoryId,
                isActive: true,
              },
            });
          }
        }
        this.logger.debug({ id }, "Updating insurer key value category record");
        return tx.insurerKeyValueCategory.update({
          where: { id },
          data: {
            gInsurerId: updateData.gInsurerId,
            categoryName: updateData.categoryName,
            description: updateData.description,
            isActive: updateData.isActive,
            updatedBy: updateData.updatedBy || "user002",
          },
        });
      });
      this.logger.info(
        { action: "UPDATE_CATEGORY_SUCCESS", categoryId: updatedCategory.id },
        `Category "${updatedCategory.categoryName}" updated successfully`
      );
      await this.auditHelper
        .log({
          entityTypeId: 'insurerKeyValueCategory',
          entityId: updatedCategory.id,
          actionDesc: "UPDATE",
          sourceService: "motor-insurance-svc",
          severity: "INFO",
          fullBeforeData: updateData,
          fullAfterData: updatedCategory,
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
        ...updatedCategory,
        gInsurerName: insurer?.companyName ?? null,
      };
    } catch (error: any) {
      this.logger.error(
        { action: "UPDATE_CATEGORY_ERROR", error: error.message },
        "Failed to update category"
      );
      await this.auditHelper
        .log({
          entityTypeId: 'insurerKeyValueCategory',
          entityId: dto.id,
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
      ResponseFactory.internalError(
        error.message || "Failed to update insurer key value category."
      );
    }
  }

  async listCategories(filters: {
    page: number;
    limit: number;
    searchTerm?: string;
    sortBy?: string;
    sortOrder?: "asc" | "desc";
    isActive?: boolean;
    dropdown?: boolean;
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
      } = filters;

      const skip = dropdown ? undefined : (page - 1) * limit;
      const take = dropdown ? undefined : limit;

      const allowedSortFields = ["categoryName", "createdAt", "updatedAt"];
      const orderField = allowedSortFields.includes(sortBy)
        ? sortBy
        : "createdAt";
      const orderDirection = sortOrder === "asc" ? "asc" : "desc";

      const where: any = { isDeleted: false };
      if (isActive !== undefined) where.isActive = isActive;
      if (searchTerm) {
        where.OR = [
          { categoryName: { contains: searchTerm, mode: "insensitive" } },
          { description: { contains: searchTerm, mode: "insensitive" } },
        ];
      }

      const selectFields = dropdown
        ? {
          id: true,
          categoryName: true,
          description: true,
          gInsurerId: true,
          code: true,
        }
        : undefined;

      const [items, totalItems] = await Promise.all([
        this.repo.findAll("insurerKeyValueCategory", {
          skip,
          take,
          where,
          orderBy: { [orderField]: orderDirection },
          select: selectFields,
        }),
        dropdown ? Promise.resolve(0) : this.repo.count("insurerKeyValueCategory", where),
      ]);

      const enrichedItems = await Promise.all(
        items.map(async (item: any) => {
          if (item.gInsurerId == null) {
            return {
              ...item,
              gInsurerName: null,
            };
          }

          try {
            const insurer = await this.grpcValidator.verify(
              "masters",
              "GetInsurer",
              { id: item.gInsurerId },
              "insurer master",
              { returnData: true }
            );

            if (!insurer?.companyName) {
              return null;
            }

            return {
              ...item,
              gInsurerName: insurer.companyName,
            };
          } catch {
            return null;
          }
        })
      );



      const validItems = enrichedItems.filter(item => item.gInsurerName !== null);
      if (dropdown) {
        const dropdownItems = validItems.map(item => ({
          id: item.id,
          categoryName: item.categoryName,
          description: item.description,
          code: item.code,
          gInsurerName: item.gInsurerName,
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
    } catch (error: any) {
      throw ResponseFactory.internalError(
        `Failed to list categories: ${error.message}`
      );
    }
  }

  async deleteCategory(ids: string[], meta?: any) {
    try {
      const existingCategories: any = await this.repo.findAll(
        "insurerKeyValueCategory",
        {
          where: { id: { in: ids }, isDeleted: false },
        }
      );

      const foundIds = existingCategories.map((cat) => cat.id);
      const notFoundIds = ids.filter((id) => !foundIds.includes(id));

      if (notFoundIds.length > 0) {
        this.logger.warn(
          {
            action: "DELETE_INSURER_KEY_VALUE_CATEGORY_PARTIAL_NOT_FOUND",
            notFoundIds,
          },
          `Some key value category not found: ${notFoundIds.join(", ")}`
        );

        throw ResponseFactory.notFound(
          `Category(ies) with ID(s) ${notFoundIds.join(", ")} not found or already deleted`
        );
      }

      const mappedStores = await this.prisma.insurerKeyValueStore.findMany({
        where: { categoryId: { in: foundIds }, isDeleted: false },
        select: { categoryId: true },
      });

      if (mappedStores.length > 0) {
        const mappedIds = [...new Set(mappedStores.map((s) => s.categoryId))];
        throw ResponseFactory.conflict(
          `Cannot delete categories with ID(s) ${mappedIds.join(
            ", "
          )} because they have mapped key-value store entries`
        );
      }
      this.logger.info(
        {
          action: "DELETE_INSURER_KEY_VALUE_CATEGORY_SUCCESS",
          deletedIds: foundIds,
        },
        "key value category soft deleted successfully"
      );

      await this.prisma.insurerKeyValueCategory.updateMany({
        where: { id: { in: foundIds } },
        data: { isDeleted: true, deletedAt: new Date() },
      });
      this.logger.info(
        {
          action: "DELETE_INSURER_KEY_VALUE_CATEGORY_SUCCESS",
          deletedIds: foundIds,
        },
        "Insurer key value category(s) soft deleted successfully"
      );
      await this.auditHelper
        .log({
          entityTypeId: 'insurerKeyValueCategory',
          entityId: foundIds.join(","),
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
        .catch((err) =>
          this.logger.error({ action: "AUDIT_LOG_FAILED", error: err.message })
        );
    } catch (error) {
      await this.auditHelper
        .log({
          entityTypeId: 'insurerKeyValueCategory',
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
