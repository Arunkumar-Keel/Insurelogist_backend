import { Inject, Injectable } from "@nestjs/common";
import { CreateAddonsDto, UpdateAddonsDto } from "./dto/general-addon.dto";
import { RepositoryService } from "@app/shared/repositories/prisma.respository";
import {
  GeneralAddon,
  GeneralProductAddonMap,
} from "../general-coverage/interface/general-addon.interface";
import { ResponseFactory } from "@app/shared";
import { ResponseMessages } from "@app/shared/utils/response-messages";
import { GeneralKeyValueStore } from "../general-key-value-store/interface/general-key-value-store.interface";
import { AuditPublisher } from "@app/shared/audit-log/audit-publisher";
import type { Logger } from "pino";

@Injectable()
export class GeneralAddonsService {
  constructor(
    private readonly repo: RepositoryService,
    private readonly auditHelper: AuditPublisher,
    @Inject("LOGGER") private readonly logger: Logger,
  ) {}

  // ─────────────────────────────────────────────────────────────────────────────
  // Private Helpers
  // ─────────────────────────────────────────────────────────────────────────────

  private async getRawAddonById(addonId: string) {
    return this.repo.findFirst(
      "generalAddon",
      { id: addonId, isDeleted: false },
      undefined,
      {
        productMappings: {
          where: { isDeleted: false },
          include: {
            product: { include: { category: true } },
            policyType: true,
          },
        },
      },
    );
  }

  private mapAddons(item: any) {
    return {
      id: item?.id,
      name: item?.name,
      description: item?.description,
      autoApply: item?.autoApply,
      mandatory: item?.mandatory,
      sortOrder: item?.sortOrder,
      isActive: item?.isActive,
      createdBy: item?.createdBy,
      updatedBy: item?.updatedBy,
      createdAt: item?.createdAt,
      updatedAt: item?.updatedAt,

      // ── Arrays instead of single values ──────────────────────────────
      productIds: item?.productIds ?? [],
      policyTypeIds: item?.policyTypeIds ?? [],
      products: item?.products ?? [],
      policyTypes: item?.policyTypes ?? [],
    };
  }

  private normalizeAddon(rawAddon: any) {
    const mappings: any[] = rawAddon?.productMappings ?? [];

    return {
      ...rawAddon,
      productIds: [...new Set(mappings.map((m) => m.productId))],
      policyTypeIds: [...new Set(mappings.map((m) => m.policyTypeId))],

      // ── Products deduplicated with category ──────────────────────────
      products: Object.values(
        mappings.reduce(
          (acc, m) => {
            if (m.product && !acc[m.product.id]) {
              acc[m.product.id] = {
                id: m.product.id,
                keyName: m.product.keyName,
                categoryId: m.product.categoryId,
                category: m.product.category
                  ? {
                      id: m.product.category.id,
                      categoryName: m.product.category.categoryName,
                      description: m.product.category.description,
                      isActive: m.product.category.isActive,
                    }
                  : null,
              };
            }
            return acc;
          },
          {} as Record<string, any>,
        ),
      ),

      // ── PolicyTypes deduplicated ─────────────────────────────────────
      policyTypes: Object.values(
        mappings.reduce(
          (acc, m) => {
            if (m.policyType && !acc[m.policyType.id]) {
              acc[m.policyType.id] = {
                id: m.policyType.id,
                keyName: m.policyType.keyName,
              };
            }
            return acc;
          },
          {} as Record<string, any>,
        ),
      ),
    };
  }
  // ─────────────────────────────────────────────────────────────────────────────
  // CREATE
  // ─────────────────────────────────────────────────────────────────────────────

  async createGeneralAddons(payload: { meta?: any } & CreateAddonsDto) {
    const { meta, ...dto } = payload;
    try {
      // ── Duplicate check ──────────────────────────────────────────────────────
      const existingAddon = await this.repo.findFirst<GeneralAddon>(
        "generalAddon",
        { name: dto.name, isDeleted: false },
      );

      if (existingAddon) {
        this.logger.warn(
          { action: "CREATE_ADDON_DUPLICATE", addonName: dto.name },
          "Addon already exists",
        );
        return ResponseFactory.conflict(
          ResponseMessages.GENERAL_ADDON.ALREADY_EXISTS,
        );
      }

      // ── Validate productIds ──────────────────────────────────────────────────
      if (!dto.productIds?.length) {
        return ResponseFactory.badRequest("Missing required field: productIds");
      }

      const products = await this.repo.findAll<GeneralKeyValueStore>(
        "generalKeyValueStore",
        { where: { id: { in: dto.productIds }, isDeleted: false } },
      );

      if (products.length !== dto.productIds.length) {
        const missingIds = dto.productIds.filter(
          (id) => !products.map((p) => p.id).includes(id),
        );
        this.logger.warn(
          { action: "CREATE_ADDON_PRODUCT_NOT_FOUND", missingIds },
          "One or more products not found",
        );
        return ResponseFactory.notFound(
          ResponseMessages.GENERAL_ADDON.PRODUCT_NOT_FOUND,
        );
      }

      // ── Validate policyTypeIds ───────────────────────────────────────────────
      if (!dto.policyTypeIds?.length) {
        return ResponseFactory.badRequest(
          "Missing required field: policyTypeIds",
        );
      }

      const policyTypes = await this.repo.findAll<GeneralKeyValueStore>(
        "generalKeyValueStore",
        { where: { id: { in: dto.policyTypeIds }, isDeleted: false } },
      );

      if (policyTypes.length !== dto.policyTypeIds.length) {
        const missingIds = dto.policyTypeIds.filter(
          (id) => !policyTypes.map((p) => p.id).includes(id),
        );
        this.logger.warn(
          { action: "CREATE_ADDON_POLICY_NOT_FOUND", missingIds },
          "One or more policy types not found",
        );
        return ResponseFactory.notFound(
          ResponseMessages.GENERAL_ADDON.POLICY_NOTFOUND,
        );
      }

      // ── Create addon + mappings inside a transaction ─────────────────────────
      const createdAddon = (await this.repo.runInTransaction(async (prisma) => {
        // 1. Create the addon
        const addon = await prisma.generalAddon.create({
          data: {
            name: dto.name,
            description: dto.description,
            autoApply: dto.autoApply ?? false,
            mandatory: dto.mandatory ?? false,
            isActive: dto.isActive ?? true,
            motorCategoryId: dto.motorCategoryId,
            isPreviousPolicy: dto.isPreviousPolicy ?? false,
          },
        });

        // 2. Build all productId × policyTypeId combinations
        const mappingEntries = dto.productIds.flatMap((productId) =>
          dto.policyTypeIds.map((policyTypeId) => ({
            productId,
            addonId: addon.id,
            policyTypeId,
          })),
        );

        // 3. Bulk insert all mappings
        await prisma.generalProductAddonMap.createMany({
          data: mappingEntries,
          skipDuplicates: true,
        });

        return addon; // ← return from transaction, assigned to createdAddon
      })) as GeneralAddon;

      this.logger.info(
        {
          action: "CREATE_ADDON_SUCCESS",
          addonId: createdAddon.id,
          name: createdAddon.name,
          productIds: dto.productIds,
          policyTypeIds: dto.policyTypeIds,
          mappingsCreated: dto.productIds.length * dto.policyTypeIds.length,
        },
        "Addon created successfully",
      );

      await this.auditHelper
        .log({
          entityTypeId: "generalAddon",
          entityId: createdAddon.id,
          actionDesc: "CREATE",
          sourceService: "master-management-svc",
          severity: "INFO",
          deltaData: {
            ...createdAddon,
            productIds: dto.productIds,
            policyTypeIds: dto.policyTypeIds,
          },
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: "DOMAIN",
        })
        .catch((err) =>
          this.logger.error({ action: "AUDIT_LOG_FAILED", error: err.message }),
        );

      return this.mapAddons(createdAddon);
    } catch (error: any) {
      this.logger.error(
        {
          action: "CREATE_ADDON_ERROR",
          error: error.message,
          stack: error.stack,
        },
        "Error occurred while creating addon",
      );

      await this.auditHelper
        .log({
          entityTypeId: "generalAddon",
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
        .catch((err) =>
          this.logger.error({ action: "AUDIT_LOG_FAILED", error: err.message }),
        );

      throw error;
    }
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // GET BY ID
  // ─────────────────────────────────────────────────────────────────────────────

  async getGeneralAddons(id: string, meta?: any) {
    try {
      const addon = await this.getRawAddonById(id);

      if (!addon) {
        this.logger.warn(
          { action: "VIEW", addonId: id },
          `Addon with ID ${id} not found`,
        );
        return ResponseFactory.notFound(`Addon with ID ${id} not found`);
      }

      const response = this.mapAddons(this.normalizeAddon(addon));

      this.logger.info(
        { action: "GET_ADDON_SUCCESS", addonId: addon.id },
        "Fetched addon successfully",
      );

      if (meta?.authorization) {
        await this.auditHelper
          .log({
            entityTypeId: "generalAddon",
            entityId: id,
            actionDesc: "VIEW",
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
          .catch((err) =>
            this.logger.error({
              action: "AUDIT_LOG_FAILED",
              error: err.message,
            }),
          );
      }

      return response;
    } catch (error: any) {
      this.logger.error({ action: "VIEW", addonId: id, error: error.message });

      if (meta?.authorization) {
        await this.auditHelper
          .log({
            entityTypeId: "generalAddon",
            entityId: id,
            actionDesc: "VIEW",
            sourceService: "master-management-svc",
            severity: "ERROR",
            metadata: { error: error.message, stack: error.stack },
            requestId: meta?.requestId,
            correlationId: meta?.correlationId,
            ipAddress: meta?.ipAddress,
            userAgent: meta?.userAgent,
            performedBy: meta?.createdBy,
            performedByName: meta?.username,
            eventCategory: "DOMAIN",
          })
          .catch((err) =>
            this.logger.error({
              action: "AUDIT_LOG_FAILED",
              error: err.message,
            }),
          );
      }

      throw error;
    }
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // LIST
  // ─────────────────────────────────────────────────────────────────────────────

  async listGeneralAddons(
    page?: number,
    limit?: number,
    filters: Record<string, any> = {},
    sortBy: string = "name",
    sortOrder: "asc" | "desc" = "asc",
    searchTerm?: string,
    dropdown: boolean | string = false,
  ): Promise<{
    items: any[];
    total: number;
    currentPage?: number;
    totalPages?: number;
    limit?: number;
  }> {
    try {
      dropdown = dropdown === true || dropdown === "true";

      const parsedPage = page && page > 0 ? Number(page) : 1;
      const parsedLimit = limit && limit > 0 ? Number(limit) : 10;
      const skip = (parsedPage - 1) * parsedLimit;

      const { productId, policyTypeId, ...otherFilters } = filters;

      const where: any = { ...otherFilters, isDeleted: false };

      if (searchTerm) {
        where.name = { contains: searchTerm, mode: "insensitive" };
      }

      if (productId || policyTypeId) {
        where.productMappings = {
          some: {
            isDeleted: false,
            ...(productId ? { productId } : {}),
            ...(policyTypeId ? { policyTypeId } : {}),
          },
        };
      }

      if (dropdown) {
        const items = await this.repo.findAll<any>("generalAddon", {
          where,
          orderBy: { [sortBy]: sortOrder },
          select: { id: true, name: true },
        });

        return {
          items,
          total: items.length,
          currentPage: 0,
          totalPages: 0,
          limit: 0,
        };
      }

      const total = await this.repo.getModel("generalAddon").count({ where });

      const paginatedAddons = await this.repo.findAll<any>("generalAddon", {
        where,
        orderBy: { [sortBy]: sortOrder },
        skip,
        take: parsedLimit,
        include: {
          productMappings: {
            where: { isDeleted: false },
            include: {
              product: { include: { category: true } },
              policyType: true,
            },
          },
        },
      });

      const items = paginatedAddons.map((addon) =>
        this.mapAddons(this.normalizeAddon(addon)),
      );

      return {
        items,
        total,
        currentPage: parsedPage,
        totalPages: Math.ceil(total / parsedLimit),
        limit: parsedLimit,
      };
    } catch (error: any) {
      this.logger.error(
        {
          action: "LIST_ADDONS_ERROR",
          error: error.message,
          stack: error.stack,
          filters,
          page,
          limit,
        },
        "Error occurred while listing Addons",
      );
      throw error;
    }
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // UPDATE
  // ─────────────────────────────────────────────────────────────────────────────

  async updateGeneralAddons(id: string, dto: UpdateAddonsDto, meta?: any) {
    try {
      const existing = await this.repo.findFirst<GeneralAddon>("generalAddon", {
        id,
        isDeleted: false,
      });

      if (!existing) {
        this.logger.warn(
          { action: "UPDATE_ADDON_NOT_FOUND", addonId: id },
          `Addon with ID ${id} not found`,
        );
        return ResponseFactory.notFound(
          ResponseMessages.GENERAL_ADDON.NOT_FOUND,
        );
      }

      // ── Duplicate name check ─────────────────────────────────────────────────
      if (dto.name && dto.name !== existing.name) {
        const duplicate = await this.repo.findFirst<GeneralAddon>(
          "generalAddon",
          {
            name: dto.name,
            isDeleted: false,
          },
        );

        if (duplicate) {
          this.logger.warn(
            {
              action: "UPDATE_DUPLICATE",
              addonId: id,
              duplicateId: duplicate.id,
            },
            `Addon name '${dto.name}' already exists`,
          );
          return ResponseFactory.conflict(
            `Addon name '${dto.name}' already exists. Please choose a different name.`,
          );
        }
      }

      // ── Update addon fields ──────────────────────────────────────────────────
      const updatedAddon = await this.repo.update<
        GeneralAddon,
        Partial<GeneralAddon>
      >(
        "generalAddon",
        { id },
        {
          name: dto.name ?? existing.name,
          description: dto.description ?? existing.description,
          autoApply: dto.autoApply ?? existing.autoApply,
          mandatory: dto.mandatory ?? existing.mandatory,
          isActive: dto.isActive ?? existing.isActive,
          updatedAt: new Date(),
          updatedBy: meta?.createdBy,
          isPreviousPolicy:
            dto.isPreviousPolicy ?? existing.isPreviousPolicy ?? false,
        },
      );

      // ── Replace mappings if productIds or policyTypeIds provided ────────────
      if (dto.productIds?.length || dto.policyTypeIds?.length) {
        // Validate new productIds if provided
        if (dto.productIds?.length) {
          const products = await this.repo.findAll<GeneralKeyValueStore>(
            "generalKeyValueStore",
            { where: { id: { in: dto.productIds }, isDeleted: false } },
          );

          if (products.length !== dto.productIds.length) {
            const missingIds = dto.productIds.filter(
              (pid) => !products.map((p) => p.id).includes(pid),
            );
            this.logger.warn(
              { action: "UPDATE_ADDON_PRODUCT_NOT_FOUND", missingIds },
              "One or more products not found",
            );
            return ResponseFactory.notFound(
              ResponseMessages.GENERAL_ADDON.PRODUCT_NOT_FOUND,
            );
          }
        }

        // Validate new policyTypeIds if provided
        if (dto.policyTypeIds?.length) {
          const policyTypes = await this.repo.findAll<GeneralKeyValueStore>(
            "generalKeyValueStore",
            { where: { id: { in: dto.policyTypeIds }, isDeleted: false } },
          );

          if (policyTypes.length !== dto.policyTypeIds.length) {
            const missingIds = dto.policyTypeIds.filter(
              (pid) => !policyTypes.map((p) => p.id).includes(pid),
            );
            this.logger.warn(
              { action: "UPDATE_ADDON_POLICY_NOT_FOUND", missingIds },
              "One or more policy types not found",
            );
            return ResponseFactory.notFound(
              ResponseMessages.GENERAL_ADDON.POLICY_NOTFOUND,
            );
          }
        }

        await this.repo.runInTransaction(async (prisma) => {
          // Fetch current active mappings to resolve missing side
          const existingMappings: GeneralProductAddonMap[] =
            await prisma.generalProductAddonMap.findMany({
              where: { addonId: id, isDeleted: false },
            });

          // Resolve which IDs to use — keep current if not provided
          const resolvedProductIds = dto.productIds?.length
            ? dto.productIds
            : [...new Set(existingMappings.map((m) => m.productId))];

          const resolvedPolicyTypeIds = dto.policyTypeIds?.length
            ? dto.policyTypeIds
            : [...new Set(existingMappings.map((m) => m.policyTypeId))];

          // Soft-delete all current mappings
          await prisma.generalProductAddonMap.updateMany({
            where: { addonId: id, isDeleted: false },
            data: {
              isDeleted: true,
              updatedAt: new Date(),
              updatedBy: meta?.createdBy,
            },
          });

          // Insert new combination mappings
          const newMappings = resolvedProductIds.flatMap((productId) =>
            resolvedPolicyTypeIds.map((policyTypeId) => ({
              productId,
              addonId: id,
              policyTypeId,
            })),
          );

          await prisma.generalProductAddonMap.createMany({
            data: newMappings,
            skipDuplicates: true,
          });
        });
      }

      this.logger.info(
        { action: "UPDATE_ADDON_SUCCESS", addonId: id },
        "Addon updated successfully",
      );

      await this.auditHelper
        .log({
          entityTypeId: "generalAddon",
          entityId: id,
          actionDesc: "UPDATE",
          sourceService: "master-management-svc",
          severity: "INFO",
          fullAfterData: updatedAddon,
          fullBeforeData: existing,
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: "DOMAIN",
        })
        .catch((err) =>
          this.logger.error({ action: "AUDIT_LOG_FAILED", error: err.message }),
        );

      return this.mapAddons(updatedAddon);
    } catch (error) {
      this.logger.error(
        {
          action: "UPDATE_ADDON_ERROR",
          addonId: id,
          error: error.message,
          stack: error.stack,
        },
        "Error occurred while updating addon",
      );

      await this.auditHelper
        .log({
          entityTypeId: "generalAddon",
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
        })
        .catch((err) =>
          this.logger.error({ action: "AUDIT_LOG_FAILED", error: err.message }),
        );

      throw error;
    }
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // DELETE
  // ─────────────────────────────────────────────────────────────────────────────

  async deleteGeneralAddons(ids: string[] | string, meta?: any) {
    try {
      const idArray = Array.isArray(ids)
        ? ids.filter(Boolean)
        : [ids].filter(Boolean);

      const existingAddons = await this.repo.findAll<GeneralAddon>(
        "generalAddon",
        { where: { id: { in: idArray }, isDeleted: false } },
      );

      if (!existingAddons.length) {
        return ResponseFactory.notFound(
          "No active addons found for the given IDs.",
        );
      }

      const foundIds = existingAddons.map((a) => a.id);
      const notFoundIds = idArray.filter((id) => !foundIds.includes(id));

      if (notFoundIds.length > 0) {
        this.logger.warn(
          { action: "DELETE_ADDON_NOT_FOUND", notFoundIds },
          "Some addon IDs not found or already deleted",
        );
        return ResponseFactory.notFound(
          `Addons with IDs ${notFoundIds.join(", ")} not found or already deleted.`,
        );
      }

      // Soft-delete mappings then addons
      await this.repo.updateMany(
        "generalProductAddonMap",
        { addonId: { in: foundIds } },
        {
          isDeleted: true,
          isActive: false,
          deletedAt: new Date(),
          deletedBy: meta?.createdBy,
        },
      );

      await this.repo.updateMany(
        "generalAddon",
        { id: { in: foundIds } },
        { isDeleted: true, isActive: false, updatedAt: new Date() },
      );

      this.logger.info(
        { action: "DELETE_ADDON_SUCCESS", deletedIds: foundIds },
        `Deleted ${foundIds.length} addons successfully`,
      );

      await this.auditHelper
        .log({
          entityTypeId: "generalAddon",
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
        .catch((err) =>
          this.logger.error({ action: "AUDIT_LOG_FAILED", error: err.message }),
        );

      return ResponseFactory.success(
        { deletedAddons: foundIds.length },
        "Addons deleted successfully.",
      );
    } catch (error) {
      this.logger.error(
        {
          action: "DELETE_ADDON_ERROR",
          ids,
          error: error.message,
          stack: error.stack,
        },
        "Error occurred while deleting addons",
      );

      await this.auditHelper
        .log({
          entityTypeId: "generalAddon",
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
        .catch((err) =>
          this.logger.error({ action: "AUDIT_LOG_FAILED", error: err.message }),
        );

      throw error;
    }
  }
}
