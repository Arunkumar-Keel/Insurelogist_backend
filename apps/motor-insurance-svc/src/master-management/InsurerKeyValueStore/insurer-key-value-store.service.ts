import { Inject, Injectable } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import {
  CreateInsurerKeyValueStoreDto,
  UpdateInsurerKeyValueStoreDto,
} from "../model/dtos/insurer-key-value-store.dto";
import { RepositoryService } from "@app/shared/repositories/prisma.respository";
import { InsurerKeyValueStore } from "./interface/insurer-key-value-store.interface";
import { buildQueryOptions } from "@app/shared/utils/query-utils";
import {
  InsurerCategoryRelation,
} from "../InsurerKeyValueCategory/interface/insurer-key-value-category.interface";
import { AuditPublisher } from "@app/shared/audit-log/audit-publisher";
import type { Logger } from "pino";
import { ResponseFactory } from "@app/shared";
import { DynamicGrpcValidationService } from "@app/shared/grpc/validation/dynamic-grpc-validation.service";

@Injectable()
export class InsuranceKeyValueStoreService {

  constructor(
    private readonly prisma: PrismaService,
    private readonly repo: RepositoryService,
    private readonly grpcValidator: DynamicGrpcValidationService,
    private readonly auditHelper: AuditPublisher,
    @Inject("LOGGER") private readonly logger: Logger
  ) {
  }

  private async resolveBaseKvs(baseKvsId?: string) {
    if (!baseKvsId) return null;

    // Try GENERAL KVS
    try {
      const general = await this.grpcValidator.verify(
        "masters",
        "GetGeneralKeyValueStore",
        { id: baseKvsId },
        "general key value store",
        { returnData: true }
      );
      if (general) {
        return {
          source: "GENERAL",
          id: general.id,
          keyName: general.keyName,
          category: general.category,
          value: general.value,
        };
      }
    } catch (_) { }

    // Try MOTOR KVS
    try {
      const motor = await this.grpcValidator.verify(
        "masters",
        "GetKeyValueStore",
        { id: baseKvsId },
        "motor key value store",
        { returnData: true }
      );

      if (motor) {
        return {
          source: "MOTOR",
          id: motor.id,
          keyName: motor.keyName,
          category: motor.category,
          value: motor.value,
        };
      }
    } catch (_) { }

    return null;
  }

  private async resolveBaseKvsForList(items: any[]) {
    const uniqueIds = [
      ...new Set(items.map(i => i.baseKvsId).filter(Boolean)),
    ];

    const map: Record<string, any> = {};

    await Promise.all(
      uniqueIds.map(async (id) => {
        try {
          map[id] = await this.resolveBaseKvs(id);
        } catch {
          map[id] = null;
        }
      })
    );

    return map;
  }

  private async enrichStoreData(store: any) {
    const [
      gInsurerExists,
      baseKeyValue,
      categoryData,
      parentData,
    ] = await Promise.all([
      // Insurer
      this.grpcValidator
        .verify(
          "masters",
          "GetInsurer",
          { id: store.gInsurerId },
          "insurer master",
          { returnData: true }
        )
        .catch(() => null),

      this.resolveBaseKvs(store.baseKvsId),

      // Category
      this.prisma.insurerKeyValueCategory
        .findUnique({
          where: { id: store.categoryId, isDeleted: false },
          select: { categoryName: true },
        })
        .catch(() => null),

      // Parent
      store.parentKeyId
        ? this.prisma.insurerKeyValueStore.findUnique({
          where: { id: store.parentKeyId },
          select: { keyName: true },
        }).catch(() => null)
        : Promise.resolve(null),
    ]);

    return {
      ...store,
      gInsurerName: gInsurerExists?.companyName || null,

      baseKeyValue,

      iKeyValueCategory: categoryData?.categoryName || null,
      iStoreParentKey: parentData?.keyName || null,
    };
  }

  private async validateBaseKvs(baseKvsId?: string) {
    if (!baseKvsId) return null;

    try {
      const general = await this.grpcValidator.verify(
        "masters",
        "GetGeneralKeyValueStore",
        { id: baseKvsId },
        "general key value store",
        { returnData: true }
      );
      if (general) {
        return { source: "GENERAL", id: general.id };
      }
    } catch (_) { }

    try {
      const motor = await this.grpcValidator.verify(
        "masters",
        "GetKeyValueStore",
        { id: baseKvsId },
        "motor key value store",
        { returnData: true }
      );
      if (motor) {
        return { source: "MOTOR", id: motor.id };
      }
    } catch (_) { }

    throw ResponseFactory.notFound(
      `Base Key Value Store with ID ${baseKvsId} not found`
    );
  }


  async createStore(payload: { meta?: any } & CreateInsurerKeyValueStoreDto) {
    const { meta, ...dto } = payload;

    try {
      // Validate gInsurer via gRPC
      const gInsurerExists = await this.grpcValidator.verify(
        "masters",
        "GetInsurer",
        { id: dto.gInsurerId },
        "insurer master",
        { returnData: true }
      );

      const categoryExists =
        await this.prisma.insurerKeyValueCategory.findUnique({
          where: { id: dto.categoryId },
        });
      if (!categoryExists) {
        this.logger.warn({ categoryId: dto.categoryId }, "Category not found");
        throw ResponseFactory.notFound(
          `Insurer category with ID ${dto.categoryId} not found`
        );
      }
      let parentExists: any = null;
      if (dto.parentKeyId) {
        parentExists = await this.prisma.insurerKeyValueStore.findUnique({
          where: { id: dto.parentKeyId },
        });
        if (!parentExists) {
          this.logger.warn(
            { parentKeyId: dto.parentKeyId },
            "Parent key not found"
          );
          throw ResponseFactory.notFound(
            `Parent key with ID ${dto.parentKeyId} not found`
          );
        }
      }
      if (dto.baseKvsId) {
        await this.validateBaseKvs(dto.baseKvsId);
      }
      const create: any = await this.repo.create("insurerKeyValueStore", {
        gInsurerId: dto.gInsurerId,
        categoryId: dto.categoryId,
        baseKvsId: dto.baseKvsId,
        keyName: dto.keyName,
        code: dto.code,
        parentKeyId: dto.parentKeyId || null,
        isActive: dto.isActive ?? true,
        isDeleted: dto.isDeleted ?? false,
        createdBy: dto.createdBy,
      });
      this.logger.info(
        { action: "CREATE_STORE_SUCCESS", storeId: create.id },
        `Store "${create.keyName}" created successfully`
      );
      await this.auditHelper
        .log({
          entityTypeId: 'insurerKeyValueStore',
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
        .catch((err) =>
          this.logger.error({ action: "AUDIT_LOG_FAILED", error: err.message })
        );
      return {
        ...create,
        gInsurerName: gInsurerExists.companyName || null,
        iKeyValueCategory: categoryExists.categoryName || null,
        iStoreParentKey: parentExists?.keyName || null,
      };
    } catch (error) {
      this.logger.error(
        {
          action: "CREATE_INSURER_KEY_VALUE_STORE_ERROR",
          categoryId: dto.categoryId,
          error: error.message,
          stack: error.stack,
        },
        "Error occurred while creating insurer key value store"
      );
      await this.auditHelper
        .log({
          entityTypeId: 'insurerKeyValueStore',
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

  async getStore(id: string, meta?: any) {
    try {
      const store = await this.repo.findUnique("insurerKeyValueStore", {
        where: { id },
      });
      if (!store) {
        this.logger.warn(
          { action: "GET_INSURER_KEY_VALUE_STORE", storeId: id },
          `Key value store with ID ${id} not found`
        );
        throw ResponseFactory.notFound(`Store with ID ${id} not found`);
      }
      if (meta?.authorization) {
        await this.auditHelper.log({
          entityTypeId: 'insurerKeyValueStore',
          entityId: store.id,
          actionDesc: "VIEW",
          sourceService: "motor-insurance-svc",
          severity: "INFO",
          deltaData: store,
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
      const enriched = await this.enrichStoreData(store);

      if (enriched.gInsurerId && !enriched.gInsurerName) {
        return ResponseFactory.notFound(`Pincode with ID ${id} not found`);

      }

      if (enriched.iKeyValueCategory === null) {
        throw ResponseFactory.notFound(`Category with ID ${id} not found or deleted`);
      }
      return enriched;
    } catch (error) {
      this.logger.error(
        {
          action: "GET_INSURER_KEY_VALUE_STORE_ERROR",
          storeId: id,
          error: error.message,
        },
        "Failed to fetch key value store"
      );
      if (meta?.authorization) {
        await this.auditHelper.log({
          entityTypeId: 'insurerKeyValueStore',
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

  async getPolicy(baseKvsId: string, gInsurerId?: string) {

    try {
      const store = await this.repo.findFirst("insurerKeyValueStore", {
        baseKvsId,
        gInsurerId,
      });
      if (!store) {
        this.logger.warn(
          { action: "GET_INSURER_KEY_VALUE_STORE", baseKvsId, gInsurerId },
          `Key value store not found for policyTypeId ${baseKvsId} and insurerId ${gInsurerId}`
        );
        throw ResponseFactory.notFound(`Store not found for policyTypeId ${baseKvsId}`);
      }
      const enriched = await this.enrichStoreData(store);
      if (enriched.gInsurerId && !enriched.gInsurerName) {
        throw ResponseFactory.notFound(`Insurer with ID ${gInsurerId} not found`);
      }

      if (enriched.iKeyValueCategory === null) {
        throw ResponseFactory.notFound(`Category for policyTypeId ${baseKvsId} not found or deleted`);
      }
      return enriched;
    } catch (error) {
      throw error
    }
  }

  async updateStore(
    dto: { id: string } & UpdateInsurerKeyValueStoreDto,
    meta?: any
  ) {
    try {
      const existing = await this.repo.findUnique("insurerKeyValueStore", {
        where: { id: dto.id },
      });
      if (!existing) {
        this.logger.warn(
          {
            action: "UPDATE_INSURER_KEY_VALUE_STORE_NOT_FOUND",
            storeId: dto.id,
          },
          "Key value store not found for update"
        );
        throw ResponseFactory.notFound(`Store with ID ${dto.id} not found`);
      }
      // Validate category if provided
      if (dto.categoryId) {
        const categoryExists = await this.repo.findUnique(
          "insurerKeyValueCategory",
          {
            where: { id: dto.categoryId },
          }
        );
        if (!categoryExists) {
          throw ResponseFactory.notFound(
            `Insurer category with ID ${dto.categoryId} not found`
          );
        }
      }

      if (dto.parentKeyId) {
        const parentExists = await this.prisma.insurerKeyValueStore.findUnique({
          where: { id: dto.parentKeyId },
        });
        if (!parentExists) {
          throw ResponseFactory.notFound(
            `Parent key with ID ${dto.parentKeyId} not found`
          );
        }
      }
      if (dto.baseKvsId !== undefined) {
        if (dto.baseKvsId) {
          await this.validateBaseKvs(dto.baseKvsId);
        }
      }
      const updated = await this.repo.update(
        "insurerKeyValueStore",
        { id: dto.id },
        {
          categoryId: dto.categoryId,
          baseKvsId: dto.baseKvsId,
          keyName: dto.keyName,
          code: dto.code,
          parentKeyId: dto.parentKeyId,
          isActive: dto.isActive,
          isDeleted: dto.isDeleted,
          updatedBy: dto.updatedBy,
        }
      );

      this.logger.info(
        {
          action: "UPDATE_INSURER_KEY_VALUE_STORE_SUCCESS",
          storeId: updated.id,
        },
        "Key value store updated successfully"
      );
      await this.auditHelper
        .log({
          entityTypeId: 'insurerKeyValueStore',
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

      return this.enrichStoreData(updated);
    } catch (error) {
      this.logger.error(
        {
          action: "UPDATE_INSURER_KEY_VALUE_STORE_ERROR",
          storeId: dto.id,
          error: error.message,
        },
        "Error updating key value store"
      );
      await this.auditHelper
        .log({
          entityTypeId: 'insurerKeyValueStore',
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

      throw error;
    }
  }

  async listStores(
    page: number,
    limit: number,
    filters: Record<string, any> = {},
    sortBy: string = "createdAt",
    sortOrder: "asc" | "desc" = "desc",
    searchTerm?: string,
    dropdown: boolean = false,
    parent?: boolean
  ) {
    try {
      const parsedPage = page && page > 0 ? Number(page) : 0;
      const parsedLimit = limit && limit > 0 ? Number(limit) : 0;
      const {
        parentKeyId,
        categoryId,
        code,
        keyName,
        gInsurerId,
        isActive,
        isDeleted,
        createdBy,
        updatedBy,
      } = filters;

      let items: any[] = [];
      let total = 0;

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

        const relation = await this.repo.findFirst<InsurerCategoryRelation>(
          "insurerCategoryRelation",
          {
            childCategoryId: categoryId,
            isActive: true,
          }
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
            entityName: "insurerKeyValueStore",
            dropdown: true,
          });
          items = await this.repo.findAll("insurerKeyValueStore", {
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
        const paginated = await this.repo.findAllPaginated<InsurerKeyValueStore>(
          "insurerKeyValueStore",
          {
            where,
            skip: (parsedPage - 1) * parsedLimit,
            take: parsedLimit,
            orderBy: { [sortBy]: sortOrder },
            include: {
              category: { select: { id: true, categoryName: true, code: true } },
              parent: { select: { id: true, keyName: true } },
            },
          }
        );
        const baseKvsMap = await this.resolveBaseKvsForList(paginated.data);
        const responseItems = paginated.data.map((store: any) => ({
          id: store.id,
          keyName: store.keyName,
          code: store.code,
          categoryId: store.categoryId,
          sortOrder: store.sortOrder,
          baseKvsId: store.baseKvsId,
          baseKeyValue: baseKvsMap[store.baseKvsId] || null,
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

      const where: any = {
        ...(isActive === undefined ? {} : { isActive }),
        ...(isDeleted === undefined ? { isDeleted: false } : { isDeleted }),
        ...(gInsurerId ? { gInsurerId } : {}),
        ...(categoryId ? { categoryId } : {}),
        ...(code ? { category: { code } } : {}),
        ...(parentKeyId ? { parentKeyId } : {}),
        ...(keyName ? { keyName } : {}),
        ...(createdBy ? { createdBy } : {}),
        ...(updatedBy ? { updatedBy } : {}),
      };

      if (searchTerm) {
        where.OR = [
          { keyName: { contains: searchTerm, mode: "insensitive" } },
          { code: { contains: searchTerm, mode: "insensitive" } },
          {
            category: {
              categoryName: { contains: searchTerm, mode: "insensitive" },
            },
          },
        ];
      }

      if (dropdown) {
        const { select } = buildQueryOptions({
          entityName: "insurerKeyValueStore",
          dropdown: true,
        });

        items = await this.repo.findAll("insurerKeyValueStore", {
          where,
          select,
          orderBy: { [sortBy]: sortOrder },
        });
        total = items.length;
      } else {
        const paginated = await this.repo.findAllPaginated<InsurerKeyValueStore>(
          "insurerKeyValueStore",
          {
            where,
            skip: (parsedPage - 1) * parsedLimit,
            take: parsedLimit,
            orderBy: { [sortBy]: sortOrder },
            include: {
              category: { select: { id: true, categoryName: true, code: true } },
              parent: { select: { id: true, keyName: true } },
            },
          }
        );

        items = paginated.data;
        total = paginated.total;
      }

      const uniqueInsurerIds = [
        ...new Set(items.map((i) => i.gInsurerId).filter(Boolean)),
      ];

      const insurerMap: any = {};

      await Promise.all(
        uniqueInsurerIds.map(async (id) => {
          try {
            const data = await this.grpcValidator.verify(
              "masters",
              "GetInsurer",
              { id },
              "insurer master",
              { returnData: true }
            );
            insurerMap[id] = data?.companyName || null;
          } catch {
            insurerMap[id] = null;
          }
        })
      );
      const baseKvsMap = await this.resolveBaseKvsForList(items);

      const responseItems = items.map((store) => ({
        id: store.id,
        categoryId: store.categoryId,
        keyName: store.keyName,
        code: store.code,
        parentKeyId: store.parentKeyId,
        gInsurerId: store.gInsurerId,
        baseKvsId: store.baseKvsId,
        baseKeyValue: baseKvsMap[store.baseKvsId] || null,
        gInsurerName: insurerMap[store.gInsurerId] || null,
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
        total,
        currentPage: parsedPage,
        totalPages: Math.ceil(total / parsedLimit),
        limit: parsedLimit,
      };
    }
    catch (error) {
      this.logger.error(
        {
          action: "LIST_INSURER_KEY_VALUE_STORE_ERROR",
          error: error.message,
          stack: error.stack,
          filters,
          page,
          limit,
        },
        "Error occurred while listing insurer key value store"
      );

      throw error;
    }
  }

  async bulkDeleteStores(ids: string[], meta?: any) {
    try {
      if (!ids || ids.length === 0) {
        throw ResponseFactory.badRequest("No IDs provided for deletion");
      }

      const deleted = await this.repo.deleteMany("insurerKeyValueStore", {
        where: { id: { in: ids } },
      });
      this.logger.info(
        { action: "DELETE_KEY_VALUE_STORE_SUCCESS", ids: ids },
        "Insurer Key Value Store(s) marked as deleted successfully"
      );
      await this.auditHelper
        .log({
          entityTypeId: 'insurerKeyValueStore',
          entityId: ids.join(","),
          actionDesc: "DELETE",
          sourceService: "motor-insurance-svc",
          severity: "INFO",
          metadata: { deletedIds: ids },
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
        message: `${deleted.count} record(s) deleted successfully`,
        deletedCount: deleted.count,
      };
    } catch (error) {
      this.logger.error(
        {
          action: "DELETE_INSURER_KEY_VALUE_STORE_ERROR",
          error: error.message,
          stack: error.stack,
        },
        "Error occurred while deleting insurer"
      );
      await this.auditHelper
        .log({
          entityTypeId: 'insurerKeyValueStore',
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
      throw error;
    }
  }

  async listInsurerFeatures(filters: {
    gInsurerId?: string;
    gProductId?: string;
    gSubProductId?: string;
    isHighlight?: boolean;
    isCrmFeature?: boolean;
    isActive?: boolean;
  }) {
    const where: any = {
      isDeleted: false,
      ...(filters.gInsurerId ? { gInsurerId: filters.gInsurerId } : {}),
      ...(filters.gProductId ? { gProductId: filters.gProductId } : {}),
      ...(filters.gSubProductId ? { gSubProductId: filters.gSubProductId } : {}),
      ...(filters.isHighlight !== undefined ? { isHighlight: filters.isHighlight } : {}),
      ...(filters.isCrmFeature !== undefined ? { isCrmFeature: filters.isCrmFeature } : {}),
      ...(filters.isActive !== undefined ? { isActive: filters.isActive } : { isActive: true }),
    };

    const items = await this.repo.findAll<any>('insurerFeature', {
      where,
      orderBy: { orderOverride: 'asc' },
    });

    return {
      items: items.map((f: any) => ({
        id: f.id,
        gFeatureId: f.gFeatureId || '',
        gInsurerId: f.gInsurerId,
        gProductId: f.gProductId || '',
        gSubProductId: f.gSubProductId || '',
        iPlanVariantId: f.iPlanVariantId || '',
        isApplicable: f.isApplicable ?? true,
        featureText: f.featureText || '',
        featureCrispValue: f.featureCrispValue || '',
        scoreOverride: f.scoreOverride ?? 0,
        orderOverride: f.orderOverride ?? 0,
        isHighlight: f.isHighlight ?? false,
        isCrmFeature: f.isCrmFeature ?? true,
        isActive: f.isActive ?? true,
      })),
      totalItems: items.length,
      currentPage: 1,
      totalPages: 1
    };
  }

  async listInsurerSubProductVariants(filters: {
    page?: number;
    limit?: number;
    gInsurerId?: string;
    gSubProductId?: string;
    isActive?: boolean;
    isDeleted?: boolean;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
    id?: string;
  }) {
    const page = filters.page && filters.page > 0 ? filters.page : 1;
    const limit = filters.limit && filters.limit > 0 ? filters.limit : 100;
    
    const isIdUuid = filters.id && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(filters.id);
    const where: any = {
      ...(isIdUuid ? { id: filters.id } : {}),
      ...(filters.gInsurerId ? { gInsurerId: filters.gInsurerId } : {}),
      ...(filters.gSubProductId ? { gSubProductId: filters.gSubProductId } : {}),
      ...(filters.isActive !== undefined ? { isActive: filters.isActive } : { isActive: true }),
      ...(filters.isDeleted !== undefined ? { isDeleted: filters.isDeleted } : { isDeleted: false }),
    };

    const sortBy = filters.sortBy || 'sortOrder';
    const sortOrder = filters.sortOrder || 'asc';

    const items = await this.repo.findAll<any>('insurerSubProductVariant', {
      where,
      orderBy: { [sortBy]: sortOrder },
      skip: (page - 1) * limit,
      take: limit,
    });

    const totalItems = await this.repo.count('insurerSubProductVariant', { where });

    return {
      items: items.map((f: any) => ({
        id: f.id,
        gInsurerId: f.gInsurerId,
        gSubProductId: f.gSubProductId,
        variantCode: f.variantCode,
        variantName: f.variantName,
        sortOrder: f.sortOrder,
        isActive: f.isActive,
      })),
      totalItems,
      currentPage: page,
      totalPages: Math.ceil(totalItems / limit),
    };
  }
}
