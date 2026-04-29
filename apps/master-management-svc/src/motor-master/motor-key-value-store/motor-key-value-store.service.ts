import { Inject, Injectable } from "@nestjs/common";
import {
  CreateKeyValueStoreDto,
  UpdateKeyValueStoreDto,
} from "./dto/motor-key-value-store.dto";
import { RepositoryService } from "@app/shared/repositories/prisma.respository";
import {
  MotorCategoryRelation,
  MotorKeyValueCategory,
} from "../motor-key-value-category/interface/motor-key-value-category.interface";
import { MotorKeyValueStore } from "./interface/motor-key-value-store.interface";
import { ResponseFactory } from "@app/shared";
import { ResponseMessages } from "@app/shared/utils/response-messages";
import { buildQueryOptions } from "@app/shared/utils/query-utils";
import { AuditPublisher } from "@app/shared/audit-log/audit-publisher";
import type { Logger } from "pino";
@Injectable()
export class MotorKeyValueStoreService {
  constructor(
    private readonly auditHelper: AuditPublisher,
    private readonly repo: RepositoryService,
    @Inject("LOGGER") private readonly logger: Logger,
  ) {}

  private keyvaluestoreToResponse(item: any): any {
    return {
      id: item?.id,
      categoryId: item?.categoryId,
      keyName: item?.keyName,
      parentKeyId: item?.parentKeyId,
      sortOrder: item?.sortOrder,
      categoryName: item?.categoryName,
      code: item?.code,
      isActive: item?.isActive,
      parentCategoryId: item?.parentCategoryId,
      category: item?.category
        ? {
            id: item?.category?.id,
            categoryName: item?.category?.categoryName,
            code: item?.category?.code,
          }
        : null,
      parent: item?.parent
        ? {
            id: item?.parent?.id,
            keyName: item?.parent?.keyName,
            isActive: item?.parent?.isActive,
          }
        : null,
      createdBy: item?.createdBy,
      updatedBy: item?.updatedBy,
      createdAt: item?.createdAt,
      updatedAt: item?.updatedAt,
      isTW: item?.isTW,
    };
  }

  async createKeyValueStore(payload: { meta?: any } & CreateKeyValueStoreDto) {
    const { meta, ...dto } = payload;
    try {
      const category = await this.repo.findFirst<MotorKeyValueCategory>(
        "motorKeyValueCategory",
        { id: dto.categoryId, isDeleted: false },
      );
      if (!category) {
        this.logger.warn(
          {
            action: "CREATE_MOTOR_KEY_VALUE_STORE_CATEGORY_NOT_FOUND",
            categoryId: dto.categoryId,
          },
          "Category not found for key value creation",
        );
        return ResponseFactory.notFound(
          `Category with ID ${dto.categoryId} not found`,
        );
      }
      if (dto.parentKeyId) {
        const parent = await this.repo.findFirst<MotorKeyValueStore>(
          "motorKeyValueStore",
          { id: dto.parentKeyId, isDeleted: false },
        );
        if (!parent) {
          return ResponseFactory.notFound(
            `Parent key with ID ${dto.parentKeyId} not found`,
          );
        }

        const existingKey = await this.repo.findFirst<MotorKeyValueStore>(
          "motorKeyValueStore",
          {
            categoryId: dto.categoryId,
            keyName: dto.keyName,
            isDeleted: false,
          },
        );

        if (existingKey)
          return ResponseFactory.conflict(
            `Key '${dto.keyName}' already exists in this category`,
          );
      }

      const newStore = await this.repo.create<
        MotorKeyValueStore,
        Partial<MotorKeyValueStore>
      >("motorKeyValueStore", {
        categoryId: dto.categoryId,
        keyName: dto.keyName,
        parentKeyId: dto.parentKeyId ?? null,
        sortOrder: dto.sortOrder ?? 0,
        isActive: dto.isActive ?? true,
        createdBy: meta?.createdBy,
        isTW: dto.isTW,
      });
      this.logger.info(
        {
          action: "CREATE_MOTOR_KEY_VALUE_STORE_SUCCESS",
          storeId: newStore.id,
          categoryId: dto.categoryId,
        },
        "Motor key value store created successfully",
      );
      await this.auditHelper.log({
        entityTypeId: "motorKeyValueStore",
        entityId: newStore.id,
        actionDesc: "CREATE",
        sourceService: "master-management-svc",
        severity: "INFO",
        deltaData: newStore,
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
        performedByName: meta?.username,
        performedBy: meta?.createdBy,
        eventCategory: "DOMAIN",
      });
      return this.keyvaluestoreToResponse(newStore);
    } catch (error: any) {
      this.logger.error(
        {
          action: "CREATE_MOTOR_KEY_VALUE_STORE_ERROR",
          categoryId: dto.categoryId,
          error: error.message,
          stack: error.stack,
        },
        "Error occurred while creating motor key value store",
      );
      await this.auditHelper.log({
        entityTypeId: "motorKeyValueStore",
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
      });

      throw error;
    }
  }

  async getKeyValueStore(id: string, meta?: any) {
    try {
      const keyValue = await this.repo.findFirst<MotorKeyValueStore>(
        "motorKeyValueStore",
        { id, isDeleted: false },
        undefined,
        {
          category: {
            select: {
              id: true,
              categoryName: true,
              description: true,
              code: true,
            },
          },
          parent: {
            select: {
              id: true,
              keyName: true,
              sortOrder: true,
              isActive: true,
            },
          },
        },
      );

      if (!keyValue) {
        this.logger.warn(
          { action: "GET_MOTOR_KEY_VALUE_STORE", storeId: id },
          `Key value store with ID ${id} not found`,
        );
        return ResponseFactory.notFound(ResponseMessages.KEY_VALUE.NOT_FOUND);
      }

      const result = this.keyvaluestoreToResponse(keyValue);

      if (meta?.authorization) {
        await this.auditHelper
          .log({
            entityTypeId: "motorKeyValueStore",
            entityId: result.id,
            actionDesc: "VIEW",
            sourceService: "master-management-svc",
            severity: "INFO",
            deltaData: result,
            requestId: meta?.requestId,
            correlationId: meta?.correlationId,
            ipAddress: meta?.ipAddress,
            userAgent: meta?.userAgent,
            performedByName: meta?.username,
            performedBy: meta?.createdBy,
            eventCategory: "DOMAIN",
          })
          .catch((err) => this.logger.error("Audit log failed", err));
      }
      return result;
    } catch (error) {
      this.logger.error(
        {
          action: "GET_MOTOR_KEY_VALUE_STORE_ERROR",
          storeId: id,
          error: error.message,
        },
        "Failed to fetch key value store",
      );
      if (meta?.authorization) {
        await this.auditHelper.log({
          entityTypeId: "motorKeyValueStore",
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
        });
      }
      throw error;
    }
  }

  async listKeyValueStorePaginated(
    page: number,
    limit: number,
    filters: Record<string, any> = {},
    sortBy: string = "createdAt",
    sortOrder: "asc" | "desc" = "desc",
    searchTerm?: string,
    dropdown: boolean = false,
    parent?: boolean,
  ) {
    try {
      const parsedPage = page && page > 0 ? Number(page) : 1;
      const parsedLimit = limit && limit > 0 ? Number(limit) : 10;

      const {
        parentKeyId,
        categoryId,
        code,
        keyName,
        isActive,
        isDeleted,
        createdBy,
        updatedBy,
        isTW,
      } = filters;

      console.log(filters, "filters");

      let items: any[] = [];
      let total = 0;

      // ----- Parent Mode -----
      if (parent) {
        if (!categoryId) {
          return {
            items: [],
            total: 0,
            currentPage: parsedPage,
            totalPages: 0,
            limit: parsedLimit,
          };
        }

        // Find parent category relation
        const relation = await this.repo.findFirst<MotorCategoryRelation>(
          "motorCategoryRelation",
          {
            childCategoryId: categoryId,
            isActive: true,
          },
        );

        if (!relation?.parentCategoryId) {
          return {
            items: [],
            total: 0,
            currentPage: parsedPage,
            totalPages: 0,
            limit: parsedLimit,
          };
        }

        const parentCategoryId = relation.parentCategoryId;

        const where: any = {
          categoryId: parentCategoryId,
          isActive: true,
          isDeleted: false,
        };

        // Dropdown mode
        if (dropdown) {
          const { select } = buildQueryOptions({
            entityName: "motorKeyValueStore",
            dropdown: true,
          });
          items = await this.repo.findAll("motorKeyValueStore", {
            where,
            select,
            orderBy: { [sortBy]: sortOrder },
          });
          total = items.length;
          return {
            items,
            total,
            currentPage: parsedPage,
            totalPages: Math.ceil(total / parsedLimit),
            limit: parsedLimit,
          };
        }

        // Paginated mode
        const paginated = await this.repo.findAllPaginated<MotorKeyValueStore>(
          "motorKeyValueStore",
          {
            where,
            skip: (parsedPage - 1) * parsedLimit,
            take: parsedLimit,
            orderBy: { [sortBy]: sortOrder },
            include: {
              category: {
                select: { id: true, categoryName: true, code: true },
              },
              parent: { select: { id: true, keyName: true } },
            },
          },
        );

        const responseItems = paginated.data.map((store: any) => ({
          id: store.id,
          keyName: store.keyName,
          categoryId: store.categoryId,
          sortOrder: store.sortOrder,
          isActive: store.isActive,
          createdBy: store.createdBy,
          updatedBy: store.updatedBy,
          createdAt: store.createdAt,
          updatedAt: store.updatedAt,
          category: store.category
            ? {
                id: store.category.id,
                categoryName: store.category.categoryName,
                code: store.category.code,
              }
            : null,
          parent: store.parent
            ? { id: store.parent.id, keyName: store.parent.keyName }
            : null,
        }));

        return {
          items: responseItems,
          total: paginated.total,
          currentPage: parsedPage,
          totalPages: Math.ceil(paginated.total / parsedLimit),
          limit: parsedLimit,
        };
      }

      // ----- Normal Mode -----
      const where: any = {
        ...(isActive !== undefined ? { isActive } : {}),
        ...(isDeleted !== undefined
          ? { isDeleted: false }
          : { isDeleted: false }),
        ...(categoryId ? { categoryId } : {}),
        ...(parentKeyId ? { parentKeyId } : {}),
        ...(keyName ? { keyName } : {}),
        ...(createdBy ? { createdBy } : {}),
        ...(updatedBy ? { updatedBy } : {}),
        ...(code ? { category: { code } } : {}),
        ...(isTW ? { isTW } : {}),
      };

      // Search filter
      if (searchTerm) {
        where.OR = [
          { keyName: { contains: searchTerm, mode: "insensitive" } },
          {
            category: {
              categoryName: { contains: searchTerm, mode: "insensitive" },
            },
          },
        ];
      }

      // Dropdown mode
      if (dropdown) {
        const { select } = buildQueryOptions({
          entityName: "motorKeyValueStore",
          dropdown: true,
        });
        items = await this.repo.findAll("motorKeyValueStore", {
          where,
          select,
          orderBy: { [sortBy]: sortOrder },
        });
        total = items.length;
      } else {
        const paginated = await this.repo.findAllPaginated<MotorKeyValueStore>(
          "motorKeyValueStore",
          {
            where,
            skip: (parsedPage - 1) * parsedLimit,
            take: parsedLimit,
            orderBy: { [sortBy]: sortOrder },
            include: {
              category: {
                select: { id: true, categoryName: true, code: true },
              },
              parent: { select: { id: true, keyName: true } },
            },
          },
        );

        items = paginated.data;
        total = paginated.total;
      }

      const responseItems = items.map((store) => ({
        id: store.id,
        categoryId: store.categoryId,
        keyName: store.keyName,
        parentKeyId: store.parentKeyId,
        sortOrder: store.sortOrder,
        isActive: store.isActive,
        createdBy: store.createdBy,
        updatedBy: store.updatedBy,
        createdAt: store.createdAt,
        updatedAt: store.updatedAt,
        category: store.category
          ? {
              id: store.category.id,
              categoryName: store.category.categoryName,
              code: store.category.code,
            }
          : null,
        parent: store.parent
          ? { id: store.parent.id, keyName: store.parent.keyName }
          : null,
        isTW: store.isTW,
      }));

  
      return {
        items: responseItems,
        total,
        currentPage: parsedPage,
        totalPages: Math.ceil(total / parsedLimit),
        limit: parsedLimit,
      };
    } catch (error: any) {
      this.logger.error(
        {
          action: "LIST_MOTOR_KEY_VALUE_STORE_ERROR",
          error: error.message,
          stack: error.stack,
          filters,
          page,
          limit,
        },
        "Error occurred while listing motor key value store",
      );

      throw error;
    }
  }

  async updateKeyValueStore(
    id: string,
    dto: UpdateKeyValueStoreDto,
    meta?: any,
  ) {
    try {
      const existing = await this.repo.findFirst<MotorKeyValueStore>(
        "motorKeyValueStore",
        { id, isDeleted: false },
      );

      if (!existing) {
        this.logger.warn(
          { action: "UPDATE_MOTOR_KEY_VALUE_STORE_NOT_FOUND", storeId: id },
          "Key value store not found for update",
        );
        return ResponseFactory.notFound(ResponseMessages.KEY_VALUE.NOT_FOUND);
      }

      // ---------- DUPLICATE CHECK ----------
      if (
        (dto.keyName && dto.keyName !== existing.keyName) ||
        (dto.categoryId && dto.categoryId !== existing.categoryId)
      ) {
        const duplicate = await this.repo.findFirst<MotorKeyValueStore>(
          "motorKeyValueStore",
          {
            keyName: dto.keyName ?? existing.keyName,
            categoryId: dto.categoryId ?? existing.categoryId,
            isDeleted: false,
          },
        );

        if (duplicate && duplicate.id !== id) {
          this.logger.warn(
            {
              action: "UPDATE_MOTOR_KEY_VALUE_STORE_DUPLICATE",
              keyName: dto.keyName,
              categoryId: dto.categoryId,
            },
            "Duplicate key name found while updating key value store",
          );
          return ResponseFactory.conflict(
            ResponseMessages.KEY_VALUE.ALREADY_EXISTS,
          );
        }
      }

      // ---------- PARENT KEY VALIDATION ----------
      if (dto.parentKeyId) {
        const parentKey = await this.repo.findFirst<MotorKeyValueStore>(
          "motorKeyValueStore",
          {
            id: dto.parentKeyId,
            isDeleted: false,
            isActive: true,
          },
        );

        if (!parentKey) {
          this.logger.warn(
            {
              action: "UPDATE_MOTOR_KEY_VALUE_STORE_PARENT_NOT_FOUND",
              parentKeyId: dto.parentKeyId,
            },
            "Parent key not found or inactive during update",
          );
          return ResponseFactory.notFound(
            `Parent key with ID ${dto.parentKeyId} does not exist or is inactive`,
          );
        }
      }

      // ---------- CATEGORY VALIDATION ----------
      if (dto.categoryId) {
        const category = await this.repo.findFirst("motorKeyValueCategory", {
          id: dto.categoryId,
          isDeleted: false,
          isActive: true,
        });

        if (!category) {
          this.logger.warn(
            {
              action: "UPDATE_MOTOR_KEY_VALUE_STORE_CATEGORY_NOT_FOUND",
              categoryId: dto.categoryId,
            },
            "Category not found or inactive during update",
          );
          return ResponseFactory.notFound(
            `Category with ID ${dto.categoryId} does not exist or is inactive`,
          );
        }
      }

      // ---------- UPDATE ----------
      const updated = await this.repo.update<
        MotorKeyValueStore,
        Partial<MotorKeyValueStore>
      >(
        "motorKeyValueStore",
        { id },
        {
          keyName: dto.keyName ?? existing.keyName,
          categoryId: dto.categoryId ?? existing.categoryId,
          parentKeyId: dto.parentKeyId ?? existing.parentKeyId,
          sortOrder: dto.sortOrder ?? existing.sortOrder,
          isActive: dto.isActive ?? existing.isActive,
          updatedAt: new Date(),
          updatedBy: meta?.createdBy,
        },
      );

      this.logger.info(
        {
          action: "UPDATE_MOTOR_KEY_VALUE_STORE_SUCCESS",
          storeId: updated.id,
        },
        "Key value store updated successfully",
      );

      await this.auditHelper.log({
        entityTypeId: "motorKeyValueStore",
        entityId: updated.id,
        actionDesc: "UPDATE",
        sourceService: "master-management-svc",
        severity: "INFO",
        fullBeforeData: existing,
        fullAfterData: updated,
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
        performedByName: meta?.username,
        performedBy: meta?.createdBy,
        eventCategory: "DOMAIN",
      });

      return this.keyvaluestoreToResponse(updated);
    } catch (error) {
      this.logger.error(
        {
          action: "UPDATE_MOTOR_KEY_VALUE_STORE_ERROR",
          storeId: id,
          error: error.message,
          stack: error.stack,
        },
        "Error updating key value store",
      );

      await this.auditHelper.log({
        entityTypeId: "motorKeyValueStore",
        entityId: id,
        actionDesc: "UPDATE",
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
      });

      throw error;
    }
  }

  async deletekeyValueStore(ids: string[] | string, meta?: any) {
    try {
      const idArray = Array.isArray(ids)
        ? ids.filter(Boolean)
        : ids
            .split(",")
            .map((id) => id.trim())
            .filter(Boolean);

      const existing = await this.repo.findAll<MotorKeyValueStore>(
        "motorKeyValueStore",
        {
          where: { id: { in: idArray }, isDeleted: false },
        },
      );

      const foundIds = existing.map((kv) => kv.id);
      const notFoundIds = idArray.filter((id) => !foundIds.includes(id));

      if (notFoundIds.length > 0) {
        this.logger.warn(
          { action: "DELETE_KEY_VALUE_STORE_NOT_FOUND", ids: notFoundIds },
          `Motor key value store(s) not found or already deleted`,
        );
        return ResponseFactory.notFound(
          `Motor Key Value Store with IDs ${notFoundIds.join(", ")} not found or already deleted`,
        );
      }

      await this.repo.updateMany(
        "motorKeyValueStore",
        { id: { in: foundIds } },
        {
          isDeleted: true,
          deletedAt: new Date(),
          deletedBy: meta?.createdBy,
        },
      );
      this.logger.info(
        { action: "DELETE_KEY_VALUE_STORE_SUCCESS", ids: foundIds },
        "Motor Key Value Store(s) marked as deleted successfully",
      );
      await this.auditHelper.log({
        entityTypeId: "motorKeyValueStore",
        entityId: foundIds.join(","),
        actionDesc: "DELETE",
        sourceService: "master-management-svc",
        severity: "INFO",
        metadata: { deletedIds: foundIds },
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
        performedByName: meta?.username,
        performedBy: meta?.createdBy,
        eventCategory: "DOMAIN",
      });
      return ResponseFactory.success(
        { deletedCount: foundIds.length },
        ResponseMessages.KEY_VALUE.DELETE_SUCCESS,
      );
    } catch (error) {
      this.logger.error(
        {
          action: "DELETE_MOTOR_KEY_VALUE_STORE_ERROR",
          error: error.message,
          stack: error.stack,
        },
        "Error occurred while deleting insurer",
      );
      await this.auditHelper.log({
        entityTypeId: "motorKeyValueStore",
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
      });
      throw error;
    }
  }

  // async keyValueStoreSearch(dto: SearchKeyValueStoreDto) {
  //   const { page = 1, limit = 10, search } = dto;
  //   const skip = (page - 1) * limit;
  //   const where: any = { deleted: false };

  //   if (search && search.trim() !== '') {
  //     const term = search.trim();
  //     where.OR = [
  //       { keyName: { contains: term, mode: 'insensitive' } },
  //       { iplId: { contains: term, mode: 'insensitive' } },
  //       { categoryId: { contains: term, mode: 'insensitive' } },

  //     ];
  //   }

  //   const [items, total] = await this.prisma.$transaction([
  //     this.prisma.motorKeyValueStore.findMany({
  //       skip,
  //       take: limit,
  //       where,
  //       orderBy: { createdAt: 'desc' },
  //     }),
  //     this.prisma.motorKeyValueStore.count({ where }),
  //   ]);

  //   return { items, total, page, limit };
  // }
}
