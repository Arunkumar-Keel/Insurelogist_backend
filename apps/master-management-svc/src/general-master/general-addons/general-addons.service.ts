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
    let conf = item?.config;
    if (typeof conf === 'string') {
      try { conf = JSON.parse(conf); } catch (e) {}
    }
    const fieldType = item?.fieldType ?? conf?.fieldType ?? conf?.inputType ?? 'checkbox';

    return {
      id: item?.id,
      fieldType,

      name: item?.name,
      description: item?.description,
      autoApply: item?.autoApply,
      mandatory: item?.mandatory,
      config: typeof item?.config === 'object' && item?.config !== null ? JSON.stringify(item.config) : (item?.config ?? null),
      isGeneral: item?.isGeneral ?? false,
      categoryId: item?.categoryId ?? null,
      category: item?.category ?? null,
      motorCategoryId: item?.motorCategoryId ?? null,
      isPreviousPolicy: item?.isPreviousPolicy ?? false,
      sortOrder: item?.sortOrder ?? 0,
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

  private async resolveAddonCategoryAndConfig(addons: any[], isHealthProduct: boolean) {
    const categoryIds = [...new Set(addons.map((a: any) => a.categoryId).filter(Boolean))];

    const optionValsSet = new Set<string>();
    addons.forEach((a: any) => {
      let conf = a.config;
      if (typeof conf === "string") {
        try { conf = JSON.parse(conf); } catch (e) {}
      }
      if (conf && Array.isArray(conf?.defaultValues)) {
        conf.defaultValues.forEach((val: any) => {
          if (val !== null && val !== undefined) {
            optionValsSet.add(String(val));
          }
        });
      }
    });

    const optionVals = Array.from(optionValsSet);

    let categoryMap: Record<string, any> = {};
    let optionMap: Record<string, any> = {};

    if (categoryIds.length) {
      const primaryTable = isHealthProduct ? "healthKeyValueStore" : "generalKeyValueStore";
      let categories = await this.repo.findAll<any>(primaryTable, {
        where: { id: { in: categoryIds }, isDeleted: false },
        select: { id: true, keyName: true, categoryId: true },
      });

      if (isHealthProduct && categories.length < categoryIds.length) {
        const missingCatIds = categoryIds.filter((id) => !categories.some((c) => c.id === id));
        const genCategories = await this.repo.findAll<any>("generalKeyValueStore", {
          where: { id: { in: missingCatIds }, isDeleted: false },
          select: { id: true, keyName: true, categoryId: true },
        });
        categories = [...categories, ...genCategories];
      }

      categoryMap = categories.reduce((acc, c) => {
        acc[c.id] = { id: c.id, name: c.keyName, keyName: c.keyName, categoryId: c.categoryId };
        return acc;
      }, {} as Record<string, any>);
    }

    if (optionVals.length) {
      const primaryTable = isHealthProduct ? "healthKeyValueStore" : "generalKeyValueStore";
      let options = await this.repo.findAll<any>(primaryTable, {
        where: {
          OR: [
            { id: { in: optionVals } },
            { keyName: { in: optionVals } },
          ],
          isDeleted: false,
        },
        select: { id: true, keyName: true, categoryId: true },
      });

      if (isHealthProduct) {
        const genOptions = await this.repo.findAll<any>("generalKeyValueStore", {
          where: {
            OR: [
              { id: { in: optionVals } },
              { keyName: { in: optionVals } },
            ],
            isDeleted: false,
          },
          select: { id: true, keyName: true, categoryId: true },
        });
        options = [...options, ...genOptions];
      }

      optionMap = options.reduce((acc, o) => {
        acc[o.id] = { id: o.id, name: o.keyName, keyName: o.keyName, categoryId: o.categoryId };
        acc[o.keyName] = { id: o.id, name: o.keyName, keyName: o.keyName, categoryId: o.categoryId };
        return acc;
      }, {} as Record<string, any>);
    }

    return { categoryMap, optionMap };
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
            sortOrder: dto.sortOrder !== undefined ? Number(dto.sortOrder) : 0,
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

      const normalized = this.normalizeAddon(addon);
      if (normalized.categoryId) {
        const category = await this.repo.findFirst<any>("generalKeyValueStore", {
          id: normalized.categoryId,
          isDeleted: false,
        });
        if (category) {
          normalized.category = { id: category.id, name: category.keyName, keyName: category.keyName, categoryId: category.categoryId };
        }
      }

      const response = this.mapAddons(normalized);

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
    sortBy: string = "sortOrder",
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

      const { productId, policyTypeId, isGeneral, categoryId, ...otherFilters } = filters;

      const where: any = { ...otherFilters, isDeleted: false };

      if (isGeneral !== undefined && isGeneral !== null) {
        where.isGeneral = isGeneral === true || isGeneral === "true";
      }

      if (categoryId) {
        where.categoryId = categoryId;
      }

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

      // Normalize sortOrder direction (asc / desc)
      const direction: "asc" | "desc" =
        String(sortOrder || "asc").toLowerCase() === "desc" ? "desc" : "asc";

      // Normalize sortBy field (supports 'name', 'sortOrder', 'order', 'sort_order', 'createdAt')
      let sortField = String(sortBy || "sortOrder").trim();
      if (sortField === "order" || sortField === "sort_order") {
        sortField = "sortOrder";
      } else if (sortField === "created_at") {
        sortField = "createdAt";
      } else if (sortField === "updated_at") {
        sortField = "updatedAt";
      }

      const orderByClause: any =
        sortField === "sortOrder"
          ? [{ sortOrder: direction }, { name: "asc" }]
          : [{ [sortField]: direction }, { sortOrder: "asc" }];

      if (dropdown) {
        const items = await this.repo.findAll<any>("generalAddon", {
          where,
          orderBy: orderByClause,
          select: { id: true, name: true, config: true, isGeneral: true, categoryId: true, sortOrder: true },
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
        orderBy: orderByClause,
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

      // Populate category and config option details from healthKeyValueStore (if health product) or generalKeyValueStore
      const isHealthProduct = productId === "286e0c4f-47b5-41e6-a841-d780cf7c1edd" || filters?.isGeneral === true || filters?.isGeneral === "true";
      const { categoryMap, optionMap } = await this.resolveAddonCategoryAndConfig(paginatedAddons, isHealthProduct);

      const items = paginatedAddons.map((addon) => {
        const normalized = this.normalizeAddon(addon);
        if (normalized.categoryId && categoryMap[normalized.categoryId]) {
          normalized.category = categoryMap[normalized.categoryId];
        }

        if (normalized.config) {
          let conf = typeof normalized.config === "string" ? JSON.parse(normalized.config) : normalized.config;
          if (conf && Array.isArray(conf.defaultValues)) {
            conf.options = conf.defaultValues.map((id: string) => {
              const opt = optionMap[id];
              return opt
                ? { id: opt.id, name: opt.keyName, keyName: opt.keyName }
                : { id, name: id, keyName: id };
            });
            delete conf.defaultValues;
          }
          normalized.config = conf;
        }

        return this.mapAddons(normalized);
      });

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
          sortOrder: dto.sortOrder !== undefined ? Number(dto.sortOrder) : ((existing as any).sortOrder ?? 0),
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
