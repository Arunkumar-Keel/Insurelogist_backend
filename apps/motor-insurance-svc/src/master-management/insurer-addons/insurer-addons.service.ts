import { Inject, Injectable } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { CreateAddonsDto, UpdateAddonsDto } from "./dto/insurer-addon.dto";
import { RepositoryService } from "@app/shared/repositories/prisma.respository";
import { ResponseFactory } from "@app/shared";
import { ResponseMessages } from "@app/shared/utils/response-messages";
import {
  InsurerAddon,
  InsurerProductAddonMap,
} from "./interface/insurer-addon.interface";
import { buildQueryOptions } from "@app/shared/utils/query-utils";
import { AuditPublisher } from "@app/shared/audit-log/audit-publisher";
import type { Logger } from "pino";
import { DynamicGrpcValidationService } from "@app/shared/grpc/validation/dynamic-grpc-validation.service";
import { safe } from "@app/shared/utils/safe-execute";
import { RedisService } from "@app/shared/redis/redis.service";
@Injectable()
export class InsurerAddonsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly repo: RepositoryService,
    private readonly grpcValidator: DynamicGrpcValidationService,
    private readonly auditHelper: AuditPublisher,
    private readonly redis: RedisService,
    @Inject("LOGGER") private readonly logger: Logger,
  ) {}

  async CreateInsurerAddon(dto: CreateAddonsDto, meta?: any) {
    try {
      await this.grpcValidator.verify(
        "masters",
        "GetInsurer",
        { id: dto.gInsurerId },
        "insurer master",
        { returnData: true },
      );

      await this.grpcValidator.verify(
        "masters",
        "GetGeneralAddons",
        { id: dto.gAddonId },
        "general addons",
        { returnData: true },
      );

      const [nameExists, codeExists] = await Promise.all([
        this.prisma.insurerAddon.findFirst({
          where: {
            gInsurerId: dto.gInsurerId,
            name: dto.name,
            isDeleted: false,
          },
          select: { id: true },
        }),
        this.prisma.insurerAddon.findFirst({
          where: {
            gInsurerId: dto.gInsurerId,
            code: dto.code,
            isDeleted: false,
          },
          select: { id: true },
        }),
      ]);

      if (nameExists) {
        return ResponseFactory.conflict(
          "Addon name already exists for this insurer",
        );
      }

      if (codeExists) {
        return ResponseFactory.conflict(
          "Addon code already exists for this insurer",
        );
      }

      // if (existing) {
      //   this.logger.warn(
      //     { action: "CREATE_ADDON_DUPLICATE", addonName: dto.name },
      //     "Addon already exists"
      //   );
      //   throw ResponseFactory.conflict(
      //     ResponseMessages.INSURER_ADDON.ALREADY_EXISTS
      //   );
      // }

      if (!dto.gProductId) {
        throw ResponseFactory.badRequest("Missing required field: productId");
      }

      const product = await this.grpcValidator.verify(
        "masters",
        "getGeneralKeyValueStore",
        { id: dto.gProductId },
        "general product",
        { returnData: true },
      );

      if (!product) {
        throw ResponseFactory.notFound(
          ResponseMessages.INSURER_ADDON.PRODUCT_NOT_FOUND,
        );
      }

      if (!dto.gPolicyTypeId) {
        throw ResponseFactory.badRequest(
          "Missing required field: policyTypeId",
        );
      }

      const policyType = await this.grpcValidator.verify(
        "masters",
        "getGeneralKeyValueStore",
        { id: dto.gPolicyTypeId },
        "general policy type",
        { returnData: true },
      );

      if (!policyType) {
        throw ResponseFactory.notFound(
          ResponseMessages.INSURER_ADDON.POLICY_NOTFOUND,
        );
      }

      const addon = await this.repo.create<InsurerAddon, Partial<InsurerAddon>>(
        "insurerAddon",
        {
          name: dto.name,
          gInsurerId: dto.gInsurerId,
          gAddonId: dto.gAddonId,
          code: dto.code,
          config: dto.config ?? null,
        },
      );

      await this.repo.create<
        InsurerProductAddonMap,
        Partial<InsurerProductAddonMap>
      >("insurerAddonMap", {
        gProductId: product.id,
        iAddonId: addon.id,
        gPolicyTypeId: policyType.id,
        ...(dto.gSubProductId ? { gSubProductId: dto.gSubProductId } : {}),
        ...(dto.iPlanVariantId ? { iPlanVariantId: dto.iPlanVariantId } : {}),
        ...(dto.config ? { config: dto.config } : {}),
      });
      this.logger.info(
        { action: "CREATE_ADDON_SUCCESS", addonId: addon.id, name: addon.name },
        "Addon created successfully",
      );
      await this.auditHelper
        .log({
          entityTypeId: "insurerAddon",
          entityId: addon.id,
          actionDesc: "CREATE",
          sourceService: "motor-insurance-svc",
          severity: "INFO",
          deltaData: addon,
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

      return addon;
    } catch (error) {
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
          entityTypeId: "insurerAddon",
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
          eventCategory: "DOMAIN",
        })
        .catch((err) =>
          this.logger.error({ action: "AUDIT_LOG_FAILED", error: err.message }),
        );

      throw error;
    }
  }

  async getInsurerAddon(id: string, meta?: any) {
    try {
      const addon = await this.repo.findActiveById<InsurerAddon>(
        "insurerAddon",
        id,
      );

      if (!addon) {
        this.logger.warn(
          { action: "VIEW", addonId: id },
          `Addon with ID ${id} not found`,
        );
        throw ResponseFactory.notFound(`Addon with ID ${id} not found.`);
      }

      const mapping = await this.repo.findFirst<InsurerProductAddonMap>(
        "insurerAddonMap",
        { iAddonId: id, isDeleted: false },
      );

      const [insurer, generalAddon, product, policyType] = await Promise.all([
        addon.gInsurerId
          ? safe(
              this.grpcValidator.verify(
                "masters",
                "GetInsurer",
                { id: addon.gInsurerId },
                "insurer master",
                { returnData: true },
              ),
            )
          : null,
        addon.gAddonId
          ? safe(
              this.grpcValidator.verify(
                "masters",
                "GetGeneralAddons",
                { id: addon.gAddonId },
                "general addons",
                { returnData: true },
              ),
            )
          : null,
        mapping?.gProductId
          ? safe(
              this.grpcValidator.verify(
                "masters",
                "GetGeneralKeyValueStore",
                { id: mapping.gProductId },
                "general product",
                { returnData: true },
              ),
            )
          : null,
        mapping?.gPolicyTypeId
          ? safe(
              this.grpcValidator.verify(
                "masters",
                "GetGeneralKeyValueStore",
                { id: mapping.gPolicyTypeId },
                "general policy type",
                { returnData: true },
              ),
            )
          : null,
      ]);
      this.logger.info(
        { action: "GET_ADDON_SUCCESS", addonId: addon.id },
        `Fetched addon successfully`,
      );
      if (!insurer?.companyName) {
        throw ResponseFactory.notFound(
          `Addon with ID ${id} not found: Insurer not found`,
        );
      }

      if (!generalAddon?.addon?.name) {
        throw ResponseFactory.notFound(
          `Addon with ID ${id} not found: General addon not found`,
        );
      }

      if (mapping?.gProductId && !product?.keyName) {
        throw ResponseFactory.notFound(
          `Addon with ID ${id} not found: Product not found`,
        );
      }

      if (mapping?.gPolicyTypeId && !policyType?.keyName) {
        throw ResponseFactory.notFound(
          `Addon with ID ${id} not found: Policy type not found`,
        );
      }
      if (meta?.authorization) {
        await this.auditHelper
          .log({
            entityTypeId: "insurerAddon",
            entityId: addon.id,
            actionDesc: "VIEW",
            sourceService: "motor-insurance-svc",
            severity: "INFO",
            deltaData: addon,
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
      let effectiveConfig = mapping?.config ?? addon.config;
      effectiveConfig = await this.enrichConfigWithOptionNames(effectiveConfig);
      return {
        ...addon,
        config: effectiveConfig ? JSON.stringify(effectiveConfig) : null,
        gInsurerName: insurer?.companyName || null,
        gAddonName: generalAddon?.addon?.name || null,
        gProductId: product?.id || null,
        gProductName: product?.keyName || null,
        gSubProductId: mapping?.gSubProductId || null,
        iPlanVariantId: mapping?.iPlanVariantId || null,
        gPolicyTypeId: policyType?.id || null,
        gPolicyTypeName: policyType?.keyName || null,
      };
    } catch (error) {
      this.logger.error({ action: "VIEW", addonId: id, error: error.message });
      if (meta?.authorization) {
        await this.auditHelper
          .log({
            entityTypeId: "insurerAddon",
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
  async getInsurerAddons(
    gAddonId: string,
    gInsurerId?: string,
    iPlanVariantId?: string,
  ) {
    try {
      const addon = await this.repo.findFirst<InsurerAddon>("insurerAddon", {
        gAddonId,
        ...(gInsurerId ? { gInsurerId } : {}),
        isDeleted: false,
      });
      if (!addon) {
        this.logger.warn(
          { action: "VIEW", gAddonId, gInsurerId },
          `Addon with gAddonId ${gAddonId} not found`,
        );
        throw ResponseFactory.notFound(
          `Addon with gAddonId ${gAddonId} not found.`,
        );
      }

      let mapping = iPlanVariantId
        ? await this.repo.findFirst<InsurerProductAddonMap>("insurerAddonMap", {
            iAddonId: addon.id,
            iPlanVariantId,
            isDeleted: false,
          })
        : null;

      if (!mapping) {
        mapping = await this.repo.findFirst<InsurerProductAddonMap>(
          "insurerAddonMap",
          { iAddonId: addon.id, isDeleted: false },
        );
      }

      const [insurer, generalAddon, product, policyType] = await Promise.all([
        addon.gInsurerId
          ? safe(
              this.grpcValidator.verify(
                "masters",
                "GetInsurer",
                { id: addon.gInsurerId },
                "insurer master",
                { returnData: true },
              ),
            )
          : null,
        addon.gAddonId
          ? safe(
              this.grpcValidator.verify(
                "masters",
                "GetGeneralAddons",
                { id: addon.gAddonId },
                "general addons",
                { returnData: true },
              ),
            )
          : null,
        mapping?.gProductId
          ? safe(
              this.grpcValidator.verify(
                "masters",
                "GetGeneralKeyValueStore",
                { id: mapping.gProductId },
                "general product",
                { returnData: true },
              ),
            )
          : null,
        mapping?.gPolicyTypeId
          ? safe(
              this.grpcValidator.verify(
                "masters",
                "GetGeneralKeyValueStore",
                { id: mapping.gPolicyTypeId },
                "general policy type",
                { returnData: true },
              ),
            )
          : null,
      ]);

      this.logger.info(
        { action: "GET_ADDON_SUCCESS", addonId: addon.id },
        `Fetched addon successfully`,
      );

      if (!insurer?.companyName) {
        throw ResponseFactory.notFound(`Addon ${gAddonId}: Insurer not found`);
      }
      if (!generalAddon?.addon?.name) {
        throw ResponseFactory.notFound(
          `Addon ${gAddonId}: General addon not found`,
        );
      }
      if (mapping?.gProductId && !product?.keyName) {
        throw ResponseFactory.notFound(`Addon ${gAddonId}: Product not found`);
      }
      if (mapping?.gPolicyTypeId && !policyType?.keyName) {
        throw ResponseFactory.notFound(
          `Addon ${gAddonId}: Policy type not found`,
        );
      }

      let effectiveConfig = mapping?.config ?? addon.config;
      effectiveConfig = await this.enrichConfigWithOptionNames(effectiveConfig);

      return {
        ...addon,
        config: effectiveConfig ? JSON.stringify(effectiveConfig) : null,
        gInsurerName: insurer?.companyName ?? null,
        gAddonName: generalAddon?.addon?.name ?? null,
        gProductId: product?.id ?? null,
        gProductName: product?.keyName ?? null,
        gSubProductId: mapping?.gSubProductId ?? null,
        iPlanVariantId: mapping?.iPlanVariantId ?? null,
        gPolicyTypeId: policyType?.id ?? null,
        gPolicyTypeName: policyType?.keyName ?? null,
      };
    } catch (error) {
      this.logger.error({
        action: "VIEW",
        gAddonId,
        gInsurerId,
        error: error.message,
      });
      throw error;
    }
  }
  async updateInsurerAddon(id: string, dto: UpdateAddonsDto, meta?: any) {
    try {
      const existing = await this.repo.findOne<InsurerAddon>("insurerAddon", {
        id,
      });
      if (!existing || existing.isDeleted) {
        throw ResponseFactory.notFound(`Addon with ID ${id} not found.`);
      }

      let insurer: any = null;
      if (dto.gInsurerId && dto.gInsurerId !== existing.gInsurerId) {
        insurer = await this.grpcValidator.verify(
          "masters",
          "GetInsurer",
          { id: dto.gInsurerId },
          "insurer master",
          { returnData: true },
        );
      }

      let generalAddon: any = null;
      if (dto.gAddonId && dto.gAddonId !== existing.gAddonId) {
        generalAddon = await this.grpcValidator.verify(
          "masters",
          "GetGeneralAddons",
          { id: dto.gAddonId },
          "general addons",
          { returnData: true },
        );

        if (
          generalAddon.gInsurerId &&
          dto.gInsurerId &&
          generalAddon.gInsurerId !== dto.gInsurerId
        ) {
          throw ResponseFactory.badRequest(
            `Addon does not belong to the selected insurer. Expected insurerId ${generalAddon.gInsurerId}, received ${dto.gInsurerId}`,
          );
        }
      }

      let product: any = null;
      if (dto.gProductId) {
        product = await this.grpcValidator.verify(
          "masters",
          "getGeneralKeyValueStore",
          { id: dto.gProductId },
          "product master",
          { returnData: true },
        );
      }

      let policyType: any = null;
      if (dto.gPolicyTypeId) {
        policyType = await this.grpcValidator.verify(
          "masters",
          "getGeneralKeyValueStore",
          { id: dto.gPolicyTypeId },
          "policy type master",
          { returnData: true },
        );
      }

      if (dto.name || dto.code) {
        const duplicates = await this.repo.findAll<InsurerAddon>(
          "insurerAddon",
          {
            where: {
              isDeleted: false,
              OR: [
                ...(dto.name ? [{ name: dto.name }] : []),
                ...(dto.code ? [{ code: dto.code }] : []),
              ],
            },
          },
        );

        const duplicate = duplicates.find((d) => d.id !== id);
        if (duplicate) {
          throw ResponseFactory.conflict(
            "Addon with the same name or code already exists.",
          );
        }
      }

      const {
        gProductId,
        gSubProductId,
        gPolicyTypeId,
        iPlanVariantId,
        ...cleanDto
      } = dto;

      const updated = await this.repo.update<
        InsurerAddon,
        Partial<InsurerAddon>
      >(
        "insurerAddon",
        { id },
        {
          ...cleanDto,
          ...(dto.config !== undefined ? { config: dto.config } : {}),
          updatedAt: new Date(),
        },
      );

      if (gProductId || gPolicyTypeId || iPlanVariantId !== undefined) {
        const existingMap = await this.repo.findFirst<InsurerProductAddonMap>(
          "insurerAddonMap",
          { iAddonId: id, isDeleted: false },
        );

        if (existingMap) {
          await this.repo.update<
            InsurerProductAddonMap,
            Partial<InsurerProductAddonMap>
          >(
            "insurerAddonMap",
            { id: existingMap.id },
            {
              gProductId: gProductId ?? existingMap.gProductId,
              gPolicyTypeId: gPolicyTypeId ?? existingMap.gPolicyTypeId,
              ...(gSubProductId !== undefined ? { gSubProductId } : {}),
              ...(iPlanVariantId !== undefined ? { iPlanVariantId } : {}),
              ...(dto.config !== undefined ? { config: dto.config } : {}),
              updatedAt: new Date(),
            },
          );
        } else if (gProductId && gPolicyTypeId) {
          await this.repo.create<
            InsurerProductAddonMap,
            Partial<InsurerProductAddonMap>
          >("insurerAddonMap", {
            iAddonId: id,
            gProductId,
            gPolicyTypeId,
            ...(gSubProductId ? { gSubProductId } : {}),
            ...(iPlanVariantId ? { iPlanVariantId } : {}),
            ...(dto.config ? { config: dto.config } : {}),
          });
        }
      }

      const [resolvedInsurer, resolvedAddon] = await Promise.all([
        dto.gInsurerId
          ? this.grpcValidator.verify(
              "masters",
              "GetInsurer",
              { id: dto.gInsurerId },
              "insurer master",
              { returnData: true },
            )
          : insurer || null,

        dto.gAddonId
          ? this.grpcValidator.verify(
              "masters",
              "GetGeneralAddons",
              { id: dto.gAddonId },
              "general addons",
              { returnData: true },
            )
          : generalAddon || null,
      ]);
      this.logger.info(
        { action: "UPDATE_ADDON_SUCCESS", addonId: id },
        "Addon updated successfully",
      );

      await this.auditHelper
        .log({
          entityTypeId: "insurerAddon",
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
          eventCategory: "DOMAIN",
        })
        .catch((err) =>
          this.logger.error({ action: "AUDIT_LOG_FAILED", error: err.message }),
        );
      return {
        id: updated.id,
        name: updated.name,
        code: updated.code,
        gInsurerId: updated.gInsurerId,
        gAddonId: updated.gAddonId,
        isActive: updated.isActive,
        isDeleted: updated.isDeleted,
        gInsurerName: resolvedInsurer?.companyName || null,
        gAddonName: resolvedAddon?.addon?.name || null,
        gProductName: product?.name || null,
        gPolicyTypeName: policyType?.name || null,
      };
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
          entityTypeId: "insurerAddon",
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
          eventCategory: "DOMAIN",
        })
        .catch((err) =>
          this.logger.error({ action: "AUDIT_LOG_FAILED", error: err.message }),
        );

      throw error;
    }
  }

  async listInsurerAddons({
    page = 1,
    limit = 10,
    filters = {},
    sortBy = "createdAt",
    sortOrder = "desc",
    searchTerm,
    dropdown = false,
  }: {
    page?: number;
    limit?: number;
    filters?: Record<string, any>;
    sortBy?: string;
    sortOrder?: "asc" | "desc";
    searchTerm?: string;
    dropdown?: boolean;
  }) {
    try {
      // Extract relation-level filters that live on insurerAddonMap, not insurerAddon
      const {
        gProductId,
        gSubProductId,
        gPolicyTypeId,
        iPlanVariantId,
        workflowInstanceId,
        ...addonFilters
      } = filters;

      // 1. Fetch dynamic rules from Redis if workflowInstanceId exists
      let dynamicPlanAddons: Record<string, any> | null = null;
      if (workflowInstanceId) {
        try {
          const cachedData = await this.redis.get(`quote:${workflowInstanceId}:subproducts`);
          if (cachedData) {
            const allSubProducts = JSON.parse(cachedData);
            if (gSubProductId && allSubProducts[gSubProductId]) {
              dynamicPlanAddons = allSubProducts[gSubProductId];
            } else {
              dynamicPlanAddons = Object.assign({}, ...Object.values(allSubProducts));
            }
          }
        } catch (err) {
          this.logger.warn({ action: "FETCH_DYNAMIC_ADDONS_REDIS_FAILED", error: err.message });
        }
      }

      const queryOptions = buildQueryOptions({
        entityName: "insurerAddon",
        filters: addonFilters,
        searchTerm,
        sortBy,
        sortOrder,
        page,
        limit,
        dropdown,
        deletedField: "isDeleted",
      });

      const { dropdown: _unused, ...repoQuery } = queryOptions;

      // Build relation filter for map fields if any are supplied
      const mapFilter: Record<string, any> = { isDeleted: false };
      if (gProductId) mapFilter.gProductId = gProductId;
      if (gSubProductId) mapFilter.gSubProductId = gSubProductId;
      if (iPlanVariantId) mapFilter.iPlanVariantId = iPlanVariantId;
      if (gPolicyTypeId) mapFilter.gPolicyTypeId = gPolicyTypeId;
      const hasMapFilter =
        gProductId || gSubProductId || gPolicyTypeId || iPlanVariantId;

      const addonWhere = {
        ...repoQuery.where,
        ...(hasMapFilter ? { mappings: { some: mapFilter } } : {}),
      };

      let items: any[];
      let total: number;

      if (dropdown) {
        items = await this.repo.findAll<any>("insurerAddon", {
          where: addonWhere,
          orderBy: repoQuery.orderBy,
          select: {
            id: true,
            name: true,
            code: true,
            gInsurerId: true,
            gAddonId: true,
          },
        });
        total = items.length;
      } else {
        [items, total] = await this.repo.runInTransaction(async () => [
          await this.repo.findAll<any>("insurerAddon", {
            where: addonWhere,
            skip: repoQuery.skip,
            take: repoQuery.take,
            orderBy: repoQuery.orderBy,
          }),
          await this.repo.count("insurerAddon", addonWhere),
        ]);
      }

      if (!items.length) {
        return {
          items: [],
          totalItems: 0,
          currentPage: dropdown ? 1 : page,
          totalPages: dropdown ? 1 : Math.ceil(total / limit),
          limit: dropdown ? items.length : limit,
        };
      }

      const addonIds = items.map((a) => a.id);
      const addonMaps = await this.repo.findAll<InsurerProductAddonMap>(
        "insurerAddonMap",
        {
          where: { iAddonId: { in: addonIds }, isDeleted: false },
          select: {
            iAddonId: true,
            gProductId: true,
            gSubProductId: true,
            iPlanVariantId: true,
            gPolicyTypeId: true,
            config: true,
            isActive: true,
          },
        },
      );

      const gInsurerIds = [
        ...new Set(items.map((a) => a.gInsurerId).filter(Boolean)),
      ];
      const gAddonIds = [
        ...new Set(items.map((a) => a.gAddonId).filter(Boolean)),
      ];
      const gProductIds = [
        ...new Set(addonMaps.map((m) => m.gProductId).filter(Boolean)),
      ];
      const gPolicyTypeIds = [
        ...new Set(addonMaps.map((m) => m.gPolicyTypeId).filter(Boolean)),
      ];

      const [insurers, addonsMaster, products, policyTypes] = await Promise.all(
        [
          Promise.all(
            gInsurerIds.map((id) =>
              this.grpcValidator
                .verify("masters", "GetInsurer", { id }, "insurer master", {
                  returnData: true,
                })
                .catch(() => null),
            ),
          ),
          Promise.all(
            gAddonIds.map((id) =>
              this.grpcValidator
                .verify(
                  "masters",
                  "GetGeneralAddons",
                  { id },
                  "general addons",
                  { returnData: true },
                )
                .catch(() => null),
            ),
          ),
          Promise.all(
            gProductIds.map((id) =>
              this.grpcValidator
                .verify(
                  "masters",
                  "GetGeneralKeyValueStore",
                  { id },
                  "general product",
                  { returnData: true },
                )
                .catch(() => null),
            ),
          ),
          Promise.all(
            gPolicyTypeIds.map((id) =>
              this.grpcValidator
                .verify(
                  "masters",
                  "GetGeneralKeyValueStore",
                  { id },
                  "general policy type",
                  { returnData: true },
                )
                .catch(() => null),
            ),
          ),
        ],
      );

      // Collect all KVS IDs from effectiveConfigs to resolve names in batch
      const allKvsIds = new Set<string>();
      const rawEffectiveConfigs = items.map((addon) => {
        const mapEntry =
          (iPlanVariantId
            ? addonMaps.find(
                (m) =>
                  m.iAddonId === addon.id &&
                  m.iPlanVariantId === iPlanVariantId,
              )
            : null) ??
          (gSubProductId
            ? addonMaps.find(
                (m) =>
                  m.iAddonId === addon.id &&
                  m.gSubProductId === gSubProductId,
              )
            : null) ??
          addonMaps.find((m) => m.iAddonId === addon.id);

        let cfg = mapEntry?.config ?? addon.config;
        if (typeof cfg === "string") {
          try {
            cfg = JSON.parse(cfg);
          } catch (_) {}
        }
        if (
          cfg &&
          typeof cfg === "object" &&
          cfg.valueMapping &&
          typeof cfg.valueMapping === "object"
        ) {
          Object.keys(cfg.valueMapping).forEach((id) => allKvsIds.add(id));
        }
        return { mapEntry, cfg };
      });

      const kvsNameMap = new Map<string, string>();
      if (allKvsIds.size > 0) {
        await Promise.all(
          Array.from(allKvsIds).map(async (id) => {
            const name = await this.resolveKvsName(id);
            if (name) kvsNameMap.set(id, name);
          }),
        );
      }

      const mappedItems = items.map((addon, idx) => {
        const { mapEntry, cfg } = rawEffectiveConfigs[idx];
        const insurer = insurers.find((i) => i && i.id === addon.gInsurerId);
        const addonMaster = addonsMaster.find(
          (a) => a && a.addon?.id === addon.gAddonId,
        );
        const product = products.find(
          (p) => p && p.id === mapEntry?.gProductId,
        );
        const policyType = policyTypes.find(
          (pt) => pt && pt.id === mapEntry?.gPolicyTypeId,
        );

        const productId = mapEntry?.gProductId || null;
        const policyTypeId = mapEntry?.gPolicyTypeId || null;

        if (dropdown) {
          return {
            id: addon.id,
            name: addon.name,
            code: addon.code,
            gInsurerName: insurer?.companyName ?? null,
            gAddonName: addonMaster?.addon?.name ?? null,
            gProductId: productId,
            gProductName: product?.keyName ?? null,
            gPolicyTypeId: policyTypeId,
            gPolicyTypeName: policyType?.keyName ?? null,
          };
        }

        let effectiveConfig = cfg;
        if (
          effectiveConfig &&
          typeof effectiveConfig === "object" &&
          effectiveConfig.valueMapping &&
          typeof effectiveConfig.valueMapping === "object"
        ) {
          const options = Object.entries(effectiveConfig.valueMapping).map(
            ([kvsId, val]) => {
              const name = kvsNameMap.get(kvsId) ?? String(val);
              return {
                id: kvsId,
                name,
                keyName: name,
                value: String(val),
              };
            },
          );
          const valueNames: Record<string, string> = {};
          for (const [kvsId, val] of Object.entries(
            effectiveConfig.valueMapping,
          )) {
            valueNames[kvsId] = kvsNameMap.get(kvsId) ?? String(val);
          }
          effectiveConfig = {
            ...effectiveConfig,
            options,
            valueNames,
          };
        }

        // Look up if this addon has dynamic rules for this gSubProductId
        const dynamicRule = dynamicPlanAddons
          ? (dynamicPlanAddons[addon.code] || dynamicPlanAddons[addon.gAddonId])
          : null;

        const isMandatory = dynamicRule
          ? dynamicRule.mandatory
          : ((addon as any).mandatory ?? false);

        const selectionType = dynamicRule
          ? dynamicRule.selectionType
          : (isMandatory ? "MANDATORY" : "OPTIONAL");

        const dynamicPremium = dynamicRule?.premium ?? null;

        return {
          id: addon.id,
          name: addon.name,
          code: addon.code,
          mandatory: isMandatory,
          isMandatory: isMandatory,
          selectionType: selectionType,
          premium: dynamicPremium,
          isAutoApplied: dynamicRule?.isAutoApplied ?? isMandatory,
          config: effectiveConfig ? JSON.stringify({
            ...effectiveConfig,
            mandatory: isMandatory,
            isMandatory: isMandatory,
            selectionType: selectionType,
            premium: dynamicPremium,
          }) : null,
          gInsurerId: addon.gInsurerId,
          gInsurerName: insurer?.companyName ?? null,
          gAddonId: addon.gAddonId,
          gAddonName: addonMaster?.addon?.name ?? null,
          gProductId: productId,
          gProductName: product?.keyName ?? null,
          gSubProductId: mapEntry?.gSubProductId || null,
          iPlanVariantId: mapEntry?.iPlanVariantId || null,
          gPolicyTypeId: policyTypeId,
          gPolicyTypeName: policyType?.keyName ?? null,
          isActive: dynamicRule ? (dynamicRule.selectionType !== 'NOT_APPLICABLE') : addon.isActive,
          isDeleted: addon.isDeleted,
          createdAt: addon.createdAt?.toISOString() ?? null,
          updatedAt: addon.updatedAt?.toISOString() ?? null,
        };
      });

      const validItems = mappedItems.filter((item, idx) => {
        const { mapEntry } = rawEffectiveConfigs[idx];
        if (iPlanVariantId && mapEntry && mapEntry.isActive === false) {
          return false;
        }

        if (!item.gInsurerName || !item.gAddonName) {
          if (!item.code || !item.name) return false;
        }

        if (item.gProductId && !item.gProductName) {
          if (!item.code || !item.name) return false;
        }

        if (item.gPolicyTypeId && !item.gPolicyTypeName) {
          return false;
        }

        return true;
      });

      if (dropdown) {
        const dropdownItems = validItems.map((item) => ({
          id: item.id,
          name: item.name,
          code: item.code,
          gInsurerName: item.gInsurerName,
          gAddonName: item.gAddonName,
          gProductName: item.gProductName,
          gPolicyTypeName: item.gPolicyTypeName,
        }));

        return {
          items: dropdownItems,
          totalItems: validItems.length,
          currentPage: 1,
          totalPages: 1,
          limit: validItems.length,
        };
      }

      const validItemsCount = validItems.length;
      const totalPages = Math.ceil(total / limit);

      return {
        items: validItems,
        totalItems: validItemsCount,
        currentPage: page,
        totalPages,
        limit,
      };
    } catch (error) {
      throw ResponseFactory.internalError(
        error.message || "Failed to list insurer addons.",
      );
    }
  }

  async deleteInsurerAddons(ids: string[] | string, meta?: any) {
    try {
      const idArray = Array.isArray(ids) ? ids : [ids];

      const existing = await this.prisma.insurerAddon.findMany({
        where: { id: { in: idArray }, isDeleted: false },
      });

      const foundIds = existing.map((a) => a.id);
      const notFound = idArray.filter((id) => !foundIds.includes(id));

      if (notFound.length) {
        throw ResponseFactory.notFound(
          `Addon(s) with ID(s) ${notFound.join(", ")} not found or already deleted.`,
        );
      }

      await this.prisma.insurerAddonMap.updateMany({
        where: { iAddonId: { in: foundIds }, isDeleted: false },
        data: { isDeleted: true },
      });

      await this.prisma.insurerAddon.updateMany({
        where: { id: { in: foundIds } },
        data: { isDeleted: true },
      });

      this.logger.info(
        { action: "DELETE_ADDON_SUCCESS", deletedIds: foundIds },
        `Deleted ${foundIds.length} addons successfully`,
      );

      await this.auditHelper
        .log({
          entityTypeId: "insurerAddon",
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
          entityTypeId: "insurerAddon",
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
          eventCategory: "DOMAIN",
        })
        .catch((err) =>
          this.logger.error({ action: "AUDIT_LOG_FAILED", error: err.message }),
        );

      throw error;
    }
  }

  private async resolveKvsName(id: string): Promise<string | null> {
    if (!id || typeof id !== "string") return null;

    try {
      const res: any = await this.grpcValidator.verify(
        "masters",
        "GetKeyHealthValueStore",
        { id },
        "health key value",
        { returnData: true },
      );
      if (res?.keyName) return res.keyName;
    } catch (_) {}

    try {
      const res: any = await this.grpcValidator.verify(
        "masters",
        "getGeneralKeyValueStore",
        { id },
        "general key value",
        { returnData: true },
      );
      if (res?.keyName) return res.keyName;
    } catch (_) {}

    return null;
  }

  private async enrichConfigWithOptionNames(config: any): Promise<any> {
    if (!config) return config;
    let conf =
      typeof config === "string" ? JSON.parse(config) : { ...config };
    if (
      !conf ||
      typeof conf !== "object" ||
      !conf.valueMapping ||
      typeof conf.valueMapping !== "object"
    ) {
      return conf;
    }

    const kvsIds = Object.keys(conf.valueMapping);
    if (!kvsIds.length) return conf;

    const names = await Promise.all(
      kvsIds.map(async (id) => {
        const name = await this.resolveKvsName(id);
        return [id, name] as const;
      }),
    );

    const nameMap = new Map<string, string>();
    for (const [id, name] of names) {
      if (name) nameMap.set(id, name);
    }

    const options = Object.entries(conf.valueMapping).map(([kvsId, val]) => {
      const name = nameMap.get(kvsId) ?? String(val);
      return {
        id: kvsId,
        name,
        keyName: name,
        value: String(val),
      };
    });

    const valueNames: Record<string, string> = {};
    for (const [kvsId, val] of Object.entries(conf.valueMapping)) {
      valueNames[kvsId] = nameMap.get(kvsId) ?? String(val);
    }

    return {
      ...conf,
      options,
      valueNames,
    };
  }
}
