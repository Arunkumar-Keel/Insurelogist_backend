import { Inject, Injectable } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import {
  CreateGeneralCoveragesDto,
  UpdateCoveragedto,
} from "./dto/general-coverage.dto";
import {
  buildQueryOptions,
  DROPDOWN_FIELDS,
} from "@app/shared/utils/query-utils";
import { RepositoryService } from "@app/shared/repositories/prisma.respository";
import { ResponseFactory } from "@app/shared";
import { GeneralKeyValueStore } from "../general-key-value-store/interface/general-key-value-store.interface";
import {
  GeneralCoverage,
  GeneralProductCoverageMap,
} from "./interface/general-coverage.interface";
import { ResponseMessages } from "@app/shared/utils/response-messages";
import { AuditPublisher } from "@app/shared/audit-log/audit-publisher";
import type { Logger } from "pino";

@Injectable()
export class GeneralCoverageService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditHelper: AuditPublisher,
    private readonly repo: RepositoryService,
    @Inject("LOGGER") private readonly logger: Logger,
  ) {}

  private mapCoverage(item: any) {
    return {
      id: item?.id,
      name: item?.name,
      description: item?.description,
      coverageType: item?.coverageType
        ? { id: item?.coverageType?.id, keyName: item?.coverageType?.keyName }
        : null,
      autoApply: item?.autoApply,
      mandatory: item?.mandatory,
      isActive: item?.isActive,
      createdBy: item?.createdBy,
      updatedBy: item?.updatedBy,
      createdAt: item?.createdAt,
      updatedAt: item?.updatedAt,
      coverageTypeId: item?.coverageTypeId,
      productId: item?.productId,
      policyTypeId: item?.policyTypeId ?? [],
      product: item?.product
        ? {
            id: item?.product?.id,
            keyName: item?.product?.keyName,
            categoryId: item?.product?.categoryId,
            category: item?.product?.category
              ? {
                  id: item?.product?.category?.id,
                  categoryName: item?.product?.category?.categoryName,
                  description: item?.product?.category?.description,
                  isActive: item?.product?.category?.isActive,
                }
              : null,
          }
        : null,
      policyTypes: item?.policyTypes ?? [],

      isSelect: item?.isSelect,
      selectOptions: item?.selectOptions ?? [],

      isPreviousPolicy: item?.isPreviousPolicy,
      fieldType:item?.fieldType
    };
  }

  private async getRawCoverageById(coverageId: string) {
    const value = this.repo.findFirst(
      "generalCoverage",
      { id: coverageId, isDeleted: false },
      undefined,
      {
        coverageType: { select: { id: true, keyName: true } },
        productMappings: {
          where: { isDeleted: false },
          include: {
            product: {
              include: { category: true },
            },
            policyType: true,
          },
        },
      },
    );

    return await value;
  }

  private async normalizeCoverage(rawCoverage: any) {
    const mappings: any[] = rawCoverage?.productMappings ?? [];
    const firstMapping = mappings[0];

    let newvalue: any = null;

    if (rawCoverage?.config?.fieldType === "SELECT_VALUE") {
      const item = await this.repo.findAll<any>("motorKeyValueCategory", {
        where: {
          code: rawCoverage?.config?.sourceOptions?.categoryCode,
        },
        select: {
          id: true,
        },
      });

      const code = item[0]?.id;

      const data = await this.repo.findAll<any>("motorKeyValueStore", {
        where: {
          categoryId: code,
        },
        select: {
          keyName: true,
        },
      });

      newvalue = {
        isSelect: true,
        selectOptions: [...new Set(data.map((m) => m.keyName).filter(Boolean))],
        fieldType: "select",
      };
    } else if (rawCoverage?.config?.fieldType === "INPUT_VALUE") {
      newvalue = {
        isSelect: false,
        selectOptions: [],
        fieldType: "input",
      };
    } else {
      newvalue = {
        isSelect: false,
        selectOptions: [],
        fieldType: "checkbox",
      };
    }

    return {
      ...rawCoverage,
      ...newvalue,
      productId: firstMapping?.productId ?? null,
      product: firstMapping?.product ?? null,
      policyTypeId: [
        ...new Set(mappings.map((m) => m.policyTypeId).filter(Boolean)),
      ],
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

  async createGeneralCoverage(
    payload: { meta?: any } & CreateGeneralCoveragesDto,
  ) {
    const { meta, ...dto } = payload;
    try {
      const existingCoverage = await this.repo.findFirst<GeneralCoverage>(
        "generalCoverage",
        { name: dto.name, isDeleted: false },
      );

      if (existingCoverage) {
        this.logger.warn(
          { action: "CREATE_COVERAGE_ALREADY_EXISTS", coverageName: dto.name },
          `Coverage with name "${dto.name}" already exists`,
        );

        return ResponseFactory.conflict(
          ResponseMessages.GENERAL_COVERAGE.ALREADY_EXISTS,
        );
      }

      if (!dto.policyTypeIds?.length) {
        return ResponseFactory.badRequest(
          "Missing required field: policyTypeIds",
        );
      }

      const [coverageType, product, policyTypes] = await Promise.all([
        this.repo.findFirst<GeneralKeyValueStore>("generalKeyValueStore", {
          id: dto.coverageTypeId,
          isDeleted: false,
        }),
        this.repo.findFirst<GeneralKeyValueStore>("generalKeyValueStore", {
          id: dto.productId,
          isDeleted: false,
        }),
        this.repo.findAll<GeneralKeyValueStore>("generalKeyValueStore", {
          where: { id: { in: dto.policyTypeIds }, isDeleted: false },
        }),
      ]);

      if (!coverageType) {
        return ResponseFactory.notFound(
          ResponseMessages.GENERAL_COVERAGE.CATEGORY_FOUND,
        );
      }

      if (!product) {
        return ResponseFactory.notFound(
          ResponseMessages.GENERAL_COVERAGE.PRODUCT_NOT_FOUND,
        );
      }

      if (
        !policyTypes.length ||
        policyTypes.length !== dto.policyTypeIds.length
      ) {
        return ResponseFactory.notFound(
          ResponseMessages.GENERAL_COVERAGE.POLICY_NOTFOUND,
        );
      }

      const newCoverage = await this.repo.create<
        GeneralCoverage,
        Partial<GeneralCoverage>
      >("generalCoverage", {
        name: dto.name,
        description: dto.description,
        autoApply: dto.autoApply ?? false,
        mandatory: dto.mandatory ?? false,
        coverageTypeId: dto.coverageTypeId,
        isActive: dto.isActive ?? true,
        createdBy: meta?.createdBy,
        motorCategoryId: dto.motorCategoryId,
        isPreviousPolicy: dto.isPreviousPolicy,
        config: dto.config,
      });

      for (const pt of policyTypes) {
        await this.repo.create<
          GeneralProductCoverageMap,
          Partial<GeneralProductCoverageMap>
        >("generalProductCoverageMap", {
          productId: product.id,
          coverageId: newCoverage.id,
          policyTypeId: pt.id,
        });
      }
      this.logger.info(
        { action: "CREATE_COVERAGE_SUCCESS", coverageId: newCoverage.id },
        "Coverage created successfully",
      );
      await this.auditHelper
        .log({
          entityTypeId: "generalCoverage",
          entityId: newCoverage.id,
          actionDesc: "CREATE",
          sourceService: "master-management-svc",
          severity: "INFO",
          deltaData: newCoverage,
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

      return this.mapCoverage(newCoverage);
    } catch (error: any) {
      this.logger.error(
        {
          action: "CREATE_COVERAGE_ERROR",
          coverageName: dto.name,
          error: error.message,
        },
        "Error occurred while creating coverage",
      );

      await this.auditHelper
        .log({
          entityTypeId: "generalCoverage",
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

  async getGeneralCoverage(id: string, meta?: any) {
    try {
      const coverage = await this.getRawCoverageById(id);
      if (!coverage) {
        this.logger.warn(
          { action: "GET_COVERAGE_NOT_FOUND", coverageId: id },
          `Coverage with ID ${id} not found`,
        );

        return ResponseFactory.notFound(
          ResponseMessages.GENERAL_COVERAGE.NOT_FOUND,
        );
      }

      const response = this.mapCoverage(await this.normalizeCoverage(coverage));

      this.logger.info(
        { action: "GET_COVERAGE_SUCCESS", coverageId: id },
        "Coverage fetched successfully",
      );
      if (meta?.authorization) {
        await this.auditHelper
          .log({
            entityTypeId: "generalCoverage",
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
      this.logger.error(
        {
          action: "GET_COVERAGE_ERROR",
          coverageId: id,
          error: error.message,
          stack: error.stack,
        },
        "Error occurred while fetching coverage",
      );
      if (meta?.authorization) {
        await this.auditHelper
          .log({
            entityTypeId: "generalCoverage",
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
    }
  }

  async listGeneralCoverage(
    page?: number,
    limit?: number,
    filters: Record<string, any> = {},
    sortBy: string = "name",
    sortOrder: "asc" | "desc" = "asc",
    searchTerm?: string,
    dropdown: boolean = false,
  ): Promise<{
    items: any[];
    total: number;
    currentPage?: number;
    totalPages?: number;
    limit?: number;
  }> {
    try {
      const parsedPage = page && page > 0 ? Number(page) : 1;
      const parsedLimit = limit && limit > 0 ? Number(limit) : 10;

      const {
        policyTypeId,
        productId,
        categoryId,
        coverageTypeId,
        ...mainFilters
      } = filters;

      const queryOptions = buildQueryOptions({
        entityName: "coverage",
        filters: mainFilters,
        searchTerm,
        sortBy,
        sortOrder,
        page: parsedPage,
        limit: parsedLimit,
        dropdown,
        deletedField: "isDeleted",
      });

      const { dropdown: _unused, ...repoQuery } = queryOptions;
      if (coverageTypeId) {
        repoQuery.where = {
          ...repoQuery.where,
          coverageTypeId: coverageTypeId,
        };
      }
      const selectFields = dropdown
        ? Object.fromEntries(
            (DROPDOWN_FIELDS["coverage"] || []).map((f) => [f, true]),
          )
        : (repoQuery.select ?? {
            id: true,
            name: true,
            description: true,
            coverageTypeId: true,
            autoApply: true,
            mandatory: true,
            isActive: true,
            createdBy: true,
            updatedBy: true,
            createdAt: true,
            updatedAt: true,
          });

      let items: any[] = [];
      let total = 0;

      if (dropdown) {
        items = await this.repo.findAll("generalCoverage", {
          where: repoQuery.where,
          orderBy: repoQuery.orderBy,
          select: selectFields,
        });

        return {
          items: items.map((i) => {
            const obj: Record<string, any> = {};
            Object.keys(selectFields).forEach((key) => (obj[key] = i[key]));
            return obj;
          }),
          total: items.length,
          currentPage: 1,
          totalPages: 1,
          limit: items.length,
        };
      }

      const productMappingFilters: any = {};
      if (policyTypeId) productMappingFilters.policyTypeId = policyTypeId;
      if (productId) productMappingFilters.productId = productId;

      const productInclude: any = {
        select: {
          id: true,
          keyName: true,
          categoryId: true,
          category: {
            select: {
              id: true,
              categoryName: true,
              description: true,
              keyValues: true,
            },
          },
        },
      };

      if (categoryId) {
        productInclude.where = {
          categoryId: categoryId,
        };
      }

      [items, total] = await this.repo.runInTransaction(async () => [
        await this.repo.findAll("generalCoverage", {
          where: repoQuery.where,
          skip: repoQuery.skip,
          take: repoQuery.take,
          orderBy: repoQuery.orderBy,
          include: {
            coverageType: { select: { id: true, keyName: true } },
            productMappings: {
              where:
                Object.keys(productMappingFilters).length > 0
                  ? productMappingFilters
                  : undefined,
              include: {
                product: productInclude,
                policyType: { select: { id: true, keyName: true } },
              },
            },
          },
        }),
        await this.repo.count("generalCoverage", repoQuery.where),
      ]);

      const filteredItems = items.filter(
        (coverage) =>
          coverage.productMappings && coverage.productMappings.length > 0,
      );

      // const responseItems = filteredItems.map((addon) =>
      //   this.mapCoverage(this.normalizeCoverage(addon)),
      // );

      const responseItems = await Promise.all(
        filteredItems.map(async (addon) =>
          this.mapCoverage(await this.normalizeCoverage(addon)),
        ),
      );

      console.log(responseItems, "responseItems");

      return {
        items: responseItems,
        total: responseItems.length,
        currentPage: parsedPage,
        totalPages: repoQuery.take
          ? Math.ceil(responseItems.length / repoQuery.take)
          : 1,
        limit: parsedLimit,
      };
    } catch (error) {
      this.logger.error(
        {
          action: "LIST_COVERAGE_ERROR",
          error: error.message,
          stack: error.stack,
          filters,
          page,
          limit,
        },
        "Error occurred while listing coverage",
      );

      throw error;
    }
  }

  async updateGeneralCoverage(id: string, dto: UpdateCoveragedto, meta?: any) {
    try {
      // ── 1. Verify coverage exists ─────────────────────────────────────────────
      const existing = await this.repo.findFirst<GeneralCoverage>(
        "generalCoverage",
        { id, isDeleted: false },
      );

      if (!existing) {
        this.logger.warn(
          { action: "UPDATE_COVERAGE_NOT_FOUND", coverageId: id },
          `Coverage with ID ${id} not found`,
        );
        return ResponseFactory.notFound(`Coverage with ID ${id} not found`);
      }

      // ── 2. Duplicate name check ───────────────────────────────────────────────
      if (dto.name && dto.name !== existing.name) {
        const duplicate = await this.repo.findFirst<GeneralCoverage>(
          "generalCoverage",
          { name: dto.name, isDeleted: false },
        );
        if (duplicate && duplicate.id !== id) {
          return ResponseFactory.conflict(
            `Coverage with name "${dto.name}" already exists`,
          );
        }
      }

      // ── 3. Validate new productId if provided ────────────────────────────────
      if (dto.productId) {
        const product = await this.repo.findFirst<GeneralKeyValueStore>(
          "generalKeyValueStore",
          { id: dto.productId, isDeleted: false },
        );
        if (!product) {
          this.logger.warn(
            {
              action: "UPDATE_COVERAGE_PRODUCT_NOT_FOUND",
              productId: dto.productId,
            },
            "Product not found",
          );
          return ResponseFactory.notFound(
            ResponseMessages.GENERAL_COVERAGE.PRODUCT_NOT_FOUND,
          );
        }
      }

      // ── 4. Validate new policyTypeIds if provided ────────────────────────────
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
            { action: "UPDATE_COVERAGE_POLICY_NOT_FOUND", missingIds },
            "One or more policy types not found",
          );
          return ResponseFactory.notFound(
            ResponseMessages.GENERAL_COVERAGE.POLICY_NOTFOUND,
          );
        }
      }

      // ── 5. Update base coverage fields ────────────────────────────────────────
      const updatedCoverage = await this.repo.update<
        GeneralCoverage,
        Partial<GeneralCoverage>
      >(
        "generalCoverage",
        { id },
        {
          name: dto.name ?? existing.name,
          description: dto.description ?? existing.description,
          autoApply: dto.autoApply ?? existing.autoApply,
          mandatory: dto.mandatory ?? existing.mandatory,
          isActive: dto.isActive ?? existing.isActive,
          updatedAt: new Date(),
          updatedBy: meta?.createdBy,
          config: dto.config ?? existing?.config,
        },
      );

      // ── 6. Replace mappings if productId or policyTypeIds provided ───────────
      if (dto.productId || dto.policyTypeIds?.length) {
        await this.repo.runInTransaction(async (prisma) => {
          // Fetch current active mappings to resolve the side that is not provided
          const existingMappings: GeneralProductCoverageMap[] =
            await prisma.generalProductCoverageMap.findMany({
              where: { coverageId: id, isDeleted: false },
            });

          // Resolve which productId to use — keep current if not provided
          const resolvedProductId =
            dto.productId ??
            (existingMappings.length ? existingMappings[0].productId : null);

          // Resolve which policyTypeIds to use — keep current if not provided
          const resolvedPolicyTypeIds = dto.policyTypeIds?.length
            ? dto.policyTypeIds
            : [...new Set(existingMappings.map((m) => m.policyTypeId))];

          if (!resolvedProductId || !resolvedPolicyTypeIds.length) {
            return; // Nothing to remap
          }

          // Soft-delete all existing mappings
          await prisma.generalProductCoverageMap.updateMany({
            where: { coverageId: id, isDeleted: false },
            data: {
              isDeleted: true,
              updatedAt: new Date(),
              updatedBy: meta?.createdBy,
            },
          });

          // Bulk-insert new productId × policyTypeId combinations
          const newMappings = resolvedPolicyTypeIds.map((policyTypeId) => ({
            productId: resolvedProductId,
            coverageId: id,
            policyTypeId,
          }));

          await prisma.generalProductCoverageMap.createMany({
            data: newMappings,
            skipDuplicates: true,
          });
        });
      }

      // ── 7. Re-fetch normalised coverage for consistent response ──────────────
      const rawUpdated = await this.getRawCoverageById(id);
      // const response = this.mapCoverage(this.normalizeCoverage(rawUpdated));

      const response = this.mapCoverage(
        await this.normalizeCoverage(rawUpdated),
      );

      this.logger.info(
        {
          action: "UPDATE_COVERAGE_SUCCESS",
          coverageId: id,
          mappingsUpdated: !!(dto.productId || dto.policyTypeIds?.length),
        },
        "Coverage updated successfully",
      );

      await this.auditHelper
        .log({
          entityTypeId: "generalCoverage",
          entityId: id,
          actionDesc: "UPDATE",
          sourceService: "master-management-svc",
          severity: "INFO",
          fullBeforeData: existing,
          fullAfterData: response,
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

      return response;
    } catch (error) {
      this.logger.error(
        {
          action: "UPDATE_COVERAGE_ERROR",
          coverageId: id,
          error: error.message,
          stack: error.stack,
        },
        "Error occurred while updating coverage",
      );

      await this.auditHelper
        .log({
          entityTypeId: "generalCoverage",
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

  async deleteGeneralCoverage(ids: string[] | string, meta?: any) {
    try {
      const idArray = Array.isArray(ids)
        ? ids.filter(Boolean)
        : [ids].filter(Boolean);

      // Fetch active coverages
      const existingCoverages = await this.repo.findAll<GeneralCoverage>(
        "generalCoverage",
        { where: { id: { in: idArray }, isDeleted: false } },
      );

      if (!existingCoverages.length) {
        this.logger.warn(
          { action: "DELETE_COVERAGE_NOT_FOUND", coverageIds: idArray },
          "No active coverages found for the given IDs",
        );

        return ResponseFactory.notFound(
          "No active coverages found for the given IDs.",
        );
      }

      const foundIds = existingCoverages.map((cov) => cov.id);
      const notFoundIds = idArray.filter((id) => !foundIds.includes(id));

      if (notFoundIds.length > 0) {
        this.logger.warn(
          { action: "DELETE_COVERAGE_PARTIAL_NOT_FOUND", notFoundIds },
          "Some coverages not found or already deleted",
        );

        return ResponseFactory.notFound(
          `Coverages with IDs ${notFoundIds.join(", ")} not found or already deleted.`,
        );
      }

      // Delete associated coverage-product mappings
      await this.repo.updateMany(
        "generalProductCoverageMap",
        { coverageId: { in: foundIds } },
        {
          isDeleted: true,
          deletedAt: new Date(),
          deletedBy: meta?.createdBy,
        },
      );

      // Soft delete the coverages
      await this.repo.updateMany(
        "generalCoverage",
        { id: { in: foundIds } },
        { isDeleted: true, isActive: false, updatedAt: new Date() },
      );
      this.logger.info(
        { action: "DELETE_COVERAGE_SUCCESS", deletedIds: foundIds },
        "Coverages and their product mappings deleted successfully",
      );

      await this.auditHelper
        .log({
          entityTypeId: "generalCoverage",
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
        { deletedCoverages: foundIds.length },
        "Coverages and their product mappings deleted successfully.",
      );
    } catch (error) {
      this.logger.error(
        {
          action: "DELETE_COVERAGE_ERROR",
          error: error.message,
          stack: error.stack,
        },
        "Error occurred while deleting coverages",
      );

      await this.auditHelper
        .log({
          entityTypeId: "generalCoverage",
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

  //   async GeneralCoverageSearch(dto: SearchGeneralCoverageDto) {
  //     const { page = 1, limit = 10, search } = dto;
  //     const skip = (page - 1) * limit;
  //     const where: any = { deleted: false };

  //     if (search && search.trim() !== '') {
  //       const term = search.trim();
  //       where.OR = [
  //         { name: { contains: term, mode: 'insensitive' } },
  //         { description: { contains: term, mode: 'insensitive' } },
  //         { iplCoverageId: { contains: term, mode: 'insensitive' } },
  //       ];
  //     }

  //     const [items, total] = await this.prisma.$transaction([
  //       this.prisma.generalCoverage.findMany({
  //         skip,
  //         take: limit,
  //         where,
  //         orderBy: { name: 'asc' },
  //       }),
  //       this.prisma.generalCoverage.count({ where }),
  //     ]);

  //     return {
  //       items,
  //       total,
  //       page,
  //       limit,
  //       totalPages: Math.ceil(total / limit)
  //     };
  //   }
}
