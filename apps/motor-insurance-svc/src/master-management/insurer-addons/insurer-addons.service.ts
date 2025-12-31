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
import {
  buildQueryOptions,
  DROPDOWN_FIELDS,
} from "@app/shared/utils/query-utils";
import { AuditPublisher } from "@app/shared/audit-log/audit-publisher";
import type { Logger } from "pino";
import { DynamicGrpcValidationService } from "@app/shared/grpc/validation/dynamic-grpc-validation.service";
@Injectable()
export class InsurerAddonsService {
  private readonly repo: RepositoryService;

  constructor(
    private readonly prisma: PrismaService,
    private readonly grpcValidator: DynamicGrpcValidationService,
    private readonly auditHelper: AuditPublisher,
    @Inject("LOGGER") private readonly logger: Logger
  ) {
    this.repo = new RepositoryService(prisma);
  }

  async CreateInsurerAddon(dto: CreateAddonsDto, meta?: any) {
    try {
      await this.grpcValidator.verify(
        "masters",
        "GetInsurer",
        { id: dto.gInsurerId },
        "insurer master",
        { returnData: true }
      );

      await this.grpcValidator.verify(
        "masters",
        "GetGeneralAddons",
        { id: dto.gAddonId },
        "general addons",
        { returnData: true }
      );

      const existing = await this.prisma.insurerAddon.findFirst({
        where: {
          isDeleted: false,
          OR: [{ name: dto.name }, { code: dto.code }],
        },
      });

      if (existing) {
        this.logger.warn(
          { action: "CREATE_ADDON_DUPLICATE", addonName: dto.name },
          "Addon already exists"
        );
        throw ResponseFactory.conflict(
          ResponseMessages.INSURER_ADDON.ALREADY_EXISTS
        );
      }

      if (!dto.gProductId) {
        throw ResponseFactory.badRequest("Missing required field: productId");
      }

      const product = await this.grpcValidator.verify(
        "masters",
        "getGeneralKeyValueStore",
        { id: dto.gProductId },
        "general product",
        { returnData: true }
      );

      if (!product) {
        throw ResponseFactory.notFound(
          ResponseMessages.INSURER_ADDON.PRODUCT_NOT_FOUND
        );
      }

      if (!dto.gPolicyTypeId) {
        throw ResponseFactory.badRequest(
          "Missing required field: policyTypeId"
        );
      }

      const policyType = await this.grpcValidator.verify(
        "masters",
        "getGeneralKeyValueStore",
        { id: dto.gPolicyTypeId },
        "general policy type",
        { returnData: true }
      );

      if (!policyType) {
        throw ResponseFactory.notFound(
          ResponseMessages.INSURER_ADDON.POLICY_NOTFOUND
        );
      }

      const addon = await this.repo.create<InsurerAddon, Partial<InsurerAddon>>(
        "insurerAddon",
        {
          name: dto.name,
          gInsurerId: dto.gInsurerId,
          gAddonId: dto.gAddonId,
          code: dto.code,
        }
      );

      await this.repo.create<
        InsurerProductAddonMap,
        Partial<InsurerProductAddonMap>
      >("insurerAddonMap", {
        gProductId: product.id,
        iAddonId: addon.id,
        gPolicyTypeId: policyType.id,
      });
      this.logger.info(
        { action: "CREATE_ADDON_SUCCESS", addonId: addon.id, name: addon.name },
        "Addon created successfully"
      );
      await this.auditHelper
        .log({
          // entityTypeId: await this.entityTypeService.getEntityTypeId('generalAddon'),
          entityId: addon.id,
          actionDesc: "CREATE",
          sourceService: "insurer-service",
          severity: "INFO",
          fullAfterData: addon,
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
        })
        .catch((err) =>
          this.logger.error({ action: "AUDIT_LOG_FAILED", error: err.message })
        );

      return addon;
    } catch (error) {
      this.logger.error(
        {
          action: "CREATE_ADDON_ERROR",
          error: error.message,
          stack: error.stack,
        },
        "Error occurred while creating addon"
      );

      await this.auditHelper
        .log({
          // entityTypeId: await this.entityTypeService.getEntityTypeId('generalAddon'),
          actionDesc: "CREATE",
          sourceService: "insurer-service",
          severity: "ERROR",
          metadata: { error: error.message, stack: error.stack },
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
        })
        .catch((err) =>
          this.logger.error({ action: "AUDIT_LOG_FAILED", error: err.message })
        );

      throw error;
    }
  }

  async getInsurerAddon(id: string, meta?: any) {
    try {
      const addon = await this.repo.findOne<InsurerAddon>("insurerAddon", {
        id,
      });

      if (!addon) {
        this.logger.warn(
          { action: "VIEW", addonId: id },
          `Addon with ID ${id} not found`
        );
        throw ResponseFactory.notFound(`Addon with ID ${id} not found.`);
      }

      const mapping = await this.repo.findFirst<InsurerProductAddonMap>(
        "insurerAddonMap",
        { iAddonId: id, isDeleted: false }
      );

      const [insurer, generalAddon, product, policyType] = await Promise.all([
        this.grpcValidator.verify(
          "masters",
          "GetInsurer",
          { id: addon.gInsurerId },
          "insurer master",
          { returnData: true }
        ),
        this.grpcValidator.verify(
          "masters",
          "GetGeneralAddons",
          { id: addon.gAddonId },
          "general addons",
          { returnData: true }
        ),
        mapping?.gProductId
          ? this.grpcValidator.verify(
              "masters",
              "GetGeneralKeyValueStore",
              { id: mapping.gProductId },
              "general product",
              { returnData: true }
            )
          : null,
        mapping?.gPolicyTypeId
          ? this.grpcValidator.verify(
              "masters",
              "GetGeneralKeyValueStore",
              { id: mapping.gPolicyTypeId },
              "general policy type",
              { returnData: true }
            )
          : null,
      ]);
      this.logger.info(
        { action: "GET_ADDON_SUCCESS", addonId: addon.id },
        `Fetched addon successfully`
      );
      
      await this.auditHelper
        .log({
          // entityTypeId: await this.entityTypeService.getEntityTypeId('generalAddon'),
          entityId: addon.id,
          actionDesc: "VIEW",
          sourceService: "insurer-service",
          severity: "INFO",
          fullAfterData: addon,
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
        })
        .catch((err) =>
          this.logger.error({ action: "AUDIT_LOG_FAILED", error: err.message })
        );

      return {
        ...addon,
        gInsurerName: insurer?.companyName || null,
        gAddonName: generalAddon?.addon?.name || null,
        gProductId: product?.id || null,
        gProductName: product?.keyName || null,
        gPolicyTypeId: policyType?.id || null,
        gPolicyTypeName: policyType?.keyName || null,
      };
    } catch (error) {
      this.logger.error({ action: "VIEW", addonId: id, error: error.message });

      await this.auditHelper
        .log({
          // entityTypeId: await this.entityTypeService.getEntityTypeId('generalAddon'),
          actionDesc: "VIEW",
          sourceService: "insurer-service",
          severity: "ERROR",
          metadata: { error: error.message },
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
        })
        .catch((err) =>
          this.logger.error({ action: "AUDIT_LOG_FAILED", error: err.message })
        );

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
          { returnData: true }
        );
      }

      let generalAddon: any = null;
      if (dto.gAddonId && dto.gAddonId !== existing.gAddonId) {
        generalAddon = await this.grpcValidator.verify(
          "masters",
          "GetGeneralAddons",
          { id: dto.gAddonId },
          "general addons",
          { returnData: true }
        );

        if (
          generalAddon.gInsurerId &&
          dto.gInsurerId &&
          generalAddon.gInsurerId !== dto.gInsurerId
        ) {
          throw ResponseFactory.badRequest(
            `Addon does not belong to the selected insurer. Expected insurerId ${generalAddon.gInsurerId}, received ${dto.gInsurerId}`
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
          { returnData: true }
        );
      }

      let policyType: any = null;
      if (dto.gPolicyTypeId) {
        policyType = await this.grpcValidator.verify(
          "masters",
          "getGeneralKeyValueStore",
          { id: dto.gPolicyTypeId },
          "policy type master",
          { returnData: true }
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
          }
        );

        const duplicate = duplicates.find((d) => d.id !== id);
        if (duplicate) {
          throw ResponseFactory.conflict(
            "Addon with the same name or code already exists."
          );
        }
      }

      const { gProductId, gPolicyTypeId, ...cleanDto } = dto;

      const updated = await this.repo.update<
        InsurerAddon,
        Partial<InsurerAddon>
      >("insurerAddon", { id }, { ...cleanDto, updatedAt: new Date() });

      if (gProductId || gPolicyTypeId) {
        const existingMap = await this.repo.findFirst<InsurerProductAddonMap>(
          "insurerAddonMap",
          { iAddonId: id, isDeleted: false }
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
              updatedAt: new Date(),
            }
          );
        } else if (gProductId && gPolicyTypeId) {
          await this.repo.create<
            InsurerProductAddonMap,
            Partial<InsurerProductAddonMap>
          >("insurerAddonMap", {
            iAddonId: id,
            gProductId,
            gPolicyTypeId,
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
              { returnData: true }
            )
          : insurer || null,

        dto.gAddonId
          ? this.grpcValidator.verify(
              "masters",
              "GetGeneralAddons",
              { id: dto.gAddonId },
              "general addons",
              { returnData: true }
            )
          : generalAddon || null,
      ]);
      this.logger.info(
        { action: "UPDATE_ADDON_SUCCESS", addonId: id },
        "Addon updated successfully"
      );

      await this.auditHelper
        .log({
          // entityTypeId: await this.entityTypeService.getEntityTypeId('generalAddon'),
          entityId: id,
          actionDesc: "UPDATE",
          sourceService: "insurer-service",
          severity: "INFO",
          fullBeforeData: existing,
          fullAfterData: updated,
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
        })
        .catch((err) =>
          this.logger.error({ action: "AUDIT_LOG_FAILED", error: err.message })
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
        "Error occurred while updating addon"
      );

      await this.auditHelper
        .log({
          // entityTypeId: await this.entityTypeService.getEntityTypeId('generalAddon'),
          entityId: id,
          actionDesc: "UPDATE",
          sourceService: "insurer-service",
          severity: "ERROR",
          metadata: { error: error.message, stack: error.stack },
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
        })
        .catch((err) =>
          this.logger.error({ action: "AUDIT_LOG_FAILED", error: err.message })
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
      // --- Build base query ---
      const queryOptions = buildQueryOptions({
        entityName: "insurerAddon",
        filters,
        searchTerm,
        sortBy,
        sortOrder,
        page,
        limit,
        dropdown,
        deletedField: "isDeleted",
      });

      const { dropdown: _unused, ...repoQuery } = queryOptions;

      const selectFields = dropdown
        ? Object.fromEntries(
            (DROPDOWN_FIELDS["insurerAddon"] || []).map((f) => [f, true])
          )
        : (repoQuery.select ?? {
            id: true,
            name: true,
            code: true,
            gInsurerId: true,
            gAddonId: true,
            isActive: true,
            isDeleted: true,
            createdAt: true,
            updatedAt: true,
          });

      // --- Dropdown mode ---
      if (dropdown) {
        const items = await this.repo.findAll<any>("insurerAddon", {
          where: repoQuery.where,
          orderBy: repoQuery.orderBy,
          select: selectFields,
        });

        return {
          items,
          totalItems: items.length,
          currentPage: 1,
          totalPages: 1,
          limit: items.length,
        };
      }
      // --- Fetch paginated insurer addons ---
      const [addons, total] = await this.repo.runInTransaction(async () => [
        await this.repo.findAll<any>("insurerAddon", {
          where: repoQuery.where,
          skip: repoQuery.skip,
          take: repoQuery.take,
          orderBy: repoQuery.orderBy,
          select: selectFields,
        }),
        await this.repo.count("insurerAddon", repoQuery.where),
      ]);

      if (!addons.length) {
        return {
          items: [],
          totalItems: 0,
          currentPage: page,
          totalPages: 0,
          limit,
        };
      }

      // --- Fetch addon-product-policy mappings ---
      const addonIds = addons.map((a) => a.id);
      const addonMaps = await this.repo.findAll<InsurerProductAddonMap>(
        "insurerAddonMap",
        {
          where: { iAddonId: { in: addonIds }, isDeleted: false },
          select: { iAddonId: true, gProductId: true, gPolicyTypeId: true },
        }
      );

      // --- Collect unique related IDs ---
      const gInsurerIds = [
        ...new Set(addons.map((a) => a.gInsurerId).filter(Boolean)),
      ];
      const gAddonIds = [
        ...new Set(addons.map((a) => a.gAddonId).filter(Boolean)),
      ];
      const gProductIds = [
        ...new Set(addonMaps.map((m) => m.gProductId).filter(Boolean)),
      ];
      const gPolicyTypeIds = [
        ...new Set(addonMaps.map((m) => m.gPolicyTypeId).filter(Boolean)),
      ];

      // --- Fetch related masters via GRPC in parallel ---
      const [insurers, addonsMaster, products, policyTypes] = await Promise.all(
        [
          Promise.all(
            gInsurerIds.map((id) =>
              this.grpcValidator
                .verify("masters", "GetInsurer", { id }, "insurer master", {
                  returnData: true,
                })
                .catch(() => null)
            )
          ),
          Promise.all(
            gAddonIds.map((id) =>
              this.grpcValidator
                .verify(
                  "masters",
                  "GetGeneralAddons",
                  { id },
                  "general addons",
                  { returnData: true }
                )
                .catch(() => null)
            )
          ),
          Promise.all(
            gProductIds.map((id) =>
              this.grpcValidator
                .verify(
                  "masters",
                  "getGeneralKeyValueStore",
                  { id },
                  "general product",
                  { returnData: true }
                )
                .catch(() => null)
            )
          ),
          Promise.all(
            gPolicyTypeIds.map((id) =>
              this.grpcValidator
                .verify(
                  "masters",
                  "getGeneralKeyValueStore",
                  { id },
                  "general policy type",
                  { returnData: true }
                )
                .catch(() => null)
            )
          ),
        ]
      );

      // --- Map data with master info ---

      const mappedItems = addons.map((addon) => {
        const mapEntry = addonMaps.find((m) => m.iAddonId === addon.id);
        const insurer = insurers.find((i) => i && i.id === addon.gInsurerId);
        const addonMaster = addonsMaster.find(
          (a) => a && a.addon?.id === addon.gAddonId
        );
        const product = products.find(
          (p) => p && p.id === mapEntry?.gProductId
        );
        const policyType = policyTypes.find(
          (pt) => pt && pt.id === mapEntry?.gPolicyTypeId
        );

        return {
          id: addon.id,
          name: addon.name,
          code: addon.code,
          gInsurerId: addon.gInsurerId,
          gInsurerName: insurer?.companyName ?? null,
          gAddonId: addon.gAddonId,
          gAddonName: addonMaster?.addon?.name ?? null,
          gProductId: mapEntry?.gProductId ?? null,
          gProductName: product?.keyName ?? null,
          gPolicyTypeId: mapEntry?.gPolicyTypeId ?? null,
          gPolicyTypeName: policyType?.keyName ?? null,
          isActive: addon.isActive,
          isDeleted: addon.isDeleted,
          createdAt: addon.createdAt?.toISOString() ?? null,
          updatedAt: addon.updatedAt?.toISOString() ?? null,
        };
      });

      const totalPages = repoQuery.take ? Math.ceil(total / repoQuery.take) : 1;

      return {
        items: mappedItems,
        totalItems: total,
        currentPage: page,
        totalPages,
        limit,
      };
    } catch (error) {
      throw ResponseFactory.internalError(
        error.message || "Failed to list insurer addons."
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
          `Addon(s) with ID(s) ${notFound.join(", ")} not found or already deleted.`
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
        `Deleted ${foundIds.length} addons successfully`
      );

      await this.auditHelper
        .log({
          // entityTypeId: await this.entityTypeService.getEntityTypeId('generalAddon'),
          entityId: foundIds.join(","),
          actionDesc: "DELETE",
          sourceService: "insurer-service",
          severity: "INFO",
          fullAfterData: { deletedIds: foundIds },
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
        })
        .catch((err) =>
          this.logger.error({ action: "AUDIT_LOG_FAILED", error: err.message })
        );
      return ResponseFactory.success(
        { deletedAddons: foundIds.length },
        "Addons deleted successfully."
      );
    } catch (error) {
      this.logger.error(
        {
          action: "DELETE_ADDON_ERROR",
          ids,
          error: error.message,
          stack: error.stack,
        },
        "Error occurred while deleting addons"
      );

      await this.auditHelper
        .log({
          // entityTypeId: await this.entityTypeService.getEntityTypeId('generalAddon'),
          entityId: Array.isArray(ids) ? ids.join(",") : ids,
          actionDesc: "DELETE",
          sourceService: "insurer-service",
          severity: "ERROR",
          metadata: { error: error.message, stack: error.stack },
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
        })
        .catch((err) =>
          this.logger.error({ action: "AUDIT_LOG_FAILED", error: err.message })
        );

      throw error;
    }
  }
}
