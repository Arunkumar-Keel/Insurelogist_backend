import { Inject, Injectable } from "@nestjs/common";
import {
  CreateGeneralDiscountDto,
  UpdateGeneralDiscountDto,
} from "./dto/general-discount.dto";
import { PrismaService } from "../../prisma/prisma.service";
import { RepositoryService } from "@app/shared/repositories/prisma.respository";
import { ResponseFactory } from "@app/shared";
import { GeneralKeyValueStore } from "../general-key-value-store/interface/general-key-value-store.interface";
import {
  GeneralDiscount,
  GeneralProductDiscountMap,
} from "./interface/general-discount.interface";
import { ResponseMessages } from "@app/shared/utils/response-messages";
import { buildQueryOptions } from "@app/shared/utils/query-utils";
import { AuditPublisher } from "@app/shared/audit-log/audit-publisher";
import type { Logger } from "pino";
@Injectable()
export class GeneralDiscountService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly repo: RepositoryService,
    private readonly auditHelper: AuditPublisher,
    @Inject("LOGGER") private readonly logger: Logger,
  ) {}

  private mapDiscount(item: any) {
    return {
      id: item?.id,
      name: item?.name,
      description: item?.description,
      maxLimit: item?.maxLimit,
      autoApply: item?.autoApply,
      mandatory: item?.mandatory,
      isActive: item?.isActive,
      createdBy: item?.createdBy,
      updatedBy: item?.updatedBy,
      createdAt: item?.createdAt,
      updatedAt: item?.updatedAt,
      productId: item?.productId,
      policyTypeIds: item?.policyTypeIds ?? [],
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
      // policyType: item?.policyType ? {
      //   id: item?.policyType?.id,
      //   keyName: item?.policyType?.keyName
      // } : null
      policyTypes: item?.policyTypes ?? [],

      isPreviousPolicy: item?.isPreviousPolicy,
      config: item?.config,
      isSelect: item?.isSelect,
      selectOptions: item?.selectOptions,
      fieldType: item?.fieldType,
    };
  }

  private async getRawDiscountById(discountId: string) {
    return this.repo.findFirst(
      "generalDiscount",
      { id: discountId, isDeleted: false },
      undefined,
      {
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
  }

  private async normalizeDiscount(rawAddon: any) {
    const mapping: any[] = rawAddon?.productMappings ?? [];
    const mappingOne = rawAddon?.productMappings[0];
    let newvalue: any = null;

    if (rawAddon?.config?.fieldType === "SELECT_VALUE") {
      const item = await this.repo.findAll<any>("motorKeyValueCategory", {
        where: {
          code: rawAddon?.config?.sourceOptions?.categoryCode,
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
    } else if (rawAddon?.config?.fieldType === "INPUT_VALUE") {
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
      ...rawAddon,
      ...newvalue,
      productId: mappingOne?.productId ?? null,

      product: mappingOne?.product ?? null,
      policyTypes: Object.values(
        mapping.reduce(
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

      // policyTypeId: mapping?.policyTypeId ?? null,

      // policyType: Object.values(
      //   mapping.reduce(
      //     (acc, m) => {
      //       if (m.policyType && !acc[m.policyType.id]) {
      //         acc[m.policyType.id] = {
      //           id: m.policyType.id,
      //           keyName: m.policyType.keyName,
      //         };
      //       }
      //       return acc;
      //     },
      //     {} as Record<string, any>,
      //   ),
      // ),

      policyTypeIds: [
        ...new Set(mapping.map((m) => m.policyTypeId).filter(Boolean)),
      ],
    };
  }

  async createGeneralDiscount(
    payload: { meta?: any } & CreateGeneralDiscountDto,
  ) {
    const { meta, ...dto } = payload;
    try {
      const existingDiscount = await this.repo.findFirst<GeneralDiscount>(
        "generalDiscount",
        { name: dto.name, isDeleted: false },
      );

      if (existingDiscount) {
        this.logger.warn(
          { action: "CREATE_DISCOUNT_DUPLICATE", discountName: dto.name },
          "Discount already exists",
        );
        return ResponseFactory.conflict(
          ResponseMessages.GENERAL_DISCOUNT.ALREADY_EXISTS,
        );
      }

      let product: GeneralKeyValueStore | null = null;
      if (dto.productId) {
        product = await this.repo.findFirst<GeneralKeyValueStore>(
          "generalKeyValueStore",
          {
            id: dto.productId,
            isDeleted: false,
          },
        );

        if (!product) {
          this.logger.warn(
            {
              action: "CREATE_DISCOUNT_PRODUCT_NOT_FOUND",
              productId: dto.productId,
            },
            "Product not found for discount creation",
          );

          return ResponseFactory.notFound(
            ResponseMessages.GENERAL_DISCOUNT.PRODUCT_NOT_FOUND,
          );
        }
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

      // if (!policyType) {
      //   this.logger.warn(
      //     {
      //       action: "CREATE_DISCOUNT_POLICY_NOT_FOUND",
      //       policyTypeId: dto.policyTypeId,
      //     },
      //     "Policy type not found for discount creation",
      //   );
      //   return ResponseFactory.notFound(
      //     ResponseMessages.GENERAL_DISCOUNT.POLICY_NOTFOUND,
      //   );
      // }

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

      const discount = await this.repo.create<
        GeneralDiscount,
        Partial<GeneralDiscount>
      >("generalDiscount", {
        name: dto.name,
        description: dto.description,
        maxLimit: dto.maxLimit,
        autoApply: dto.autoApply ?? false,
        mandatory: dto.mandatory ?? false,
        isActive: dto.isActive ?? true,
        createdBy: meta?.createdBy,
        isPreviousPolicy: dto.isPreviousPolicy ?? false,
      });

      // if (product && policyType) {
      //   await this.repo.create<
      //     GeneralProductDiscountMap,
      //     Partial<GeneralProductDiscountMap>
      //   >("generalProductDiscountMap", {
      //     productId: product.id,
      //     discountId: discount.id,
      //     policyTypeId: policyType.id,
      //   });
      // }

      for (const pt of policyTypes) {
        await this.repo.create<
          GeneralProductDiscountMap,
          Partial<GeneralProductDiscountMap>
        >("generalProductDiscountMap", {
          productId: dto.productId,
          discountId: discount.id,
          policyTypeId: pt.id,
        });
      }
      this.logger.info(
        { action: "CREATE_DISCOUNT_SUCCESS", discountId: discount.id },
        "Discount created successfully",
      );

      await this.auditHelper
        .log({
          entityTypeId: "generalDiscount",
          entityId: discount.id,
          actionDesc: "CREATE",
          sourceService: "master-management-svc",
          severity: "INFO",
          deltaData: discount,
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

      return this.mapDiscount(discount);
    } catch (error) {
      this.logger.error(
        {
          action: "CREATE_DISCOUNT_ERROR",
          error: error.message,
          stack: error.stack,
        },
        "Error occurred while creating discount",
      );

      await this.auditHelper
        .log({
          entityTypeId: "generalDiscount",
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

  async getGeneralDiscount(id: string, meta?: any) {
    try {
      const discount = await this.getRawDiscountById(id);
      if (!discount) {
        return ResponseFactory.notFound(
          ResponseMessages.GENERAL_DISCOUNT.NOT_FOUND,
        );
      }
     const normalizedDiscount = await this.normalizeDiscount(discount);
    const response = this.mapDiscount(normalizedDiscount);
      this.logger.info({ action: "GET_DISCOUNT_SUCCESS", discountId: id });
      if (meta?.authorization) {
        await this.auditHelper
          .log({
            entityTypeId: "generalDiscount",
            entityId: discount.id,
            actionDesc: "CREATE",
            sourceService: "master-management-svc",
            severity: "INFO",
            deltaData: discount,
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
    } catch (error) {
      this.logger.error({
        action: "GET_GENERAL_DISCOUNT_FAILED",
        id,
        meta,
        error: error.message,
      });
      if (meta?.authorization) {
        await this.auditHelper
          .log({
            entityTypeId: "generalDiscount",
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

  async listGeneralDiscounts({
    page,
    limit,
    filters = {},
    sortBy = "name",
    sortOrder = "asc",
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
      const parsedPage = Number(page) > 0 ? Number(page) : 0;
      const parsedLimit = Number(limit) > 0 ? Number(limit) : 0;

      const { productId, policyTypeId, ...mainFilters } = filters;

      const queryOptions = buildQueryOptions({
        entityName: "discount",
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

      if (dropdown) {
        const items = await this.repo.findAll<GeneralDiscount>(
          "generalDiscount",
          {
            where: repoQuery.where,
            orderBy: repoQuery.orderBy,
            select: repoQuery.select,
          },
        );

        return {
          items,
          total: items.length,
          currentPage: 1,
          totalPages: 1,
          limit: items.length,
        };
      }

      let discounts = await this.repo.findAll<GeneralDiscount>(
        "generalDiscount",
        {
          where: repoQuery.where,
          orderBy: repoQuery.orderBy,
          skip: repoQuery.skip,
          take: repoQuery.take,
        },
      );

      const total = await this.repo.count("generalDiscount", repoQuery.where);

      if (!discounts.length) {
        return {
          items: [],
          total: 0,
          currentPage: parsedPage,
          totalPages: Math.ceil(total / parsedLimit),
          limit: parsedLimit,
        };
      }

      const discountIds = discounts.map((d) => d.id);

      let mappings: GeneralProductDiscountMap[] =
        await this.repo.findAll<GeneralProductDiscountMap>(
          "generalProductDiscountMap",
          {
            where: {
              discountId: { in: discountIds },
              ...(productId && { productId }),
              ...(policyTypeId && { policyTypeId }),
            },
          },
        );

      if (productId || policyTypeId) {
        const validDiscountIds = mappings.map((m) => m.discountId);
        discounts = discounts.filter((d) => validDiscountIds.includes(d.id));
      }

      const productIds = mappings.map((m) => m.productId).filter(Boolean);
      const policyTypeIds = mappings.map((m) => m.policyTypeId).filter(Boolean);

      const products = productIds.length
        ? await this.repo.findAll<GeneralKeyValueStore>(
            "generalKeyValueStore",
            {
              where: { id: { in: productIds }, isDeleted: false },
            },
          )
        : [];

      const policyTypes = policyTypeIds.length
        ? await this.repo.findAll<GeneralKeyValueStore>(
            "generalKeyValueStore",
            {
              where: { id: { in: policyTypeIds }, isDeleted: false },
            },
          )
        : [];

      // const items = await discounts.map(async (discount) => {
      //   const discountMappings = mappings.filter(
      //     (m) => m.discountId === discount.id,
      //   );
      //   const firstMapping = discountMappings[0];
      //   const product = firstMapping
      //     ? (products.find((p) => p.id === firstMapping.productId) ?? null)
      //     : null;
      //   const discountPolicyTypes = discountMappings
      //     .map((m) => policyTypes.find((p) => p.id === m.policyTypeId))
      //     .filter(Boolean);
      //   const uniquePolicyTypeIds = [
      //     ...new Set(
      //       discountMappings.map((m) => m.policyTypeId).filter(Boolean),
      //     ),
      //   ];

      //   let newvalue: any = null;

      //   if (discount?.config?.fieldType === "SELECT_VALUE") {
      //     const item = await this.repo.findAll<any>("motorKeyValueCategory", {
      //       where: {
      //         code: discount?.config?.sourceOptions?.categoryCode,
      //       },
      //       select: {
      //         id: true,
      //       },
      //     });

      //     const code = item[0]?.id;

      //     const data = await this.repo.findAll<any>("motorKeyValueStore", {
      //       where: {
      //         categoryId: code,
      //       },
      //       select: {
      //         keyName: true,
      //       },
      //     });

      //     newvalue = {
      //       isSelect: true,
      //       selectOptions: [
      //         ...new Set(data.map((m) => m.keyName).filter(Boolean)),
      //       ],
      //       fieldType: "select",
      //     };
      //   } else if (discount?.config?.fieldType === "INPUT_VALUE") {
      //     newvalue = {
      //       isSelect: false,
      //       selectOptions: [],
      //       fieldType: "input",
      //     };
      //   } else {
      //     newvalue = {
      //       isSelect: false,
      //       selectOptions: [],
      //       fieldType: "checkbox",
      //     };
      //   }

      //   return this.mapDiscount({
      //     ...discount,
      //     ...newvalue,
      //     productId: firstMapping?.productId ?? null,
      //     policyTypeIds: uniquePolicyTypeIds,
      //     product,
      //     policyTypes: discountPolicyTypes,
      //   });
      // });

      const items = await Promise.all(
        discounts.map(async (discount) => {
          const discountMappings = mappings.filter(
            (m) => m.discountId === discount.id,
          );

          const firstMapping = discountMappings[0];

          const product = firstMapping
            ? (products.find((p) => p.id === firstMapping.productId) ?? null)
            : null;

          const discountPolicyTypes = discountMappings
            .map((m) => policyTypes.find((p) => p.id === m.policyTypeId))
            .filter(Boolean);

          const uniquePolicyTypeIds = [
            ...new Set(
              discountMappings.map((m) => m.policyTypeId).filter(Boolean),
            ),
          ];

          let newvalue: any = null;

          if (discount?.config?.fieldType === "SELECT_VALUE") {
            const item = await this.repo.findAll<any>("motorKeyValueCategory", {
              where: {
                code: discount?.config?.sourceOptions?.categoryCode,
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
              selectOptions: [
                ...new Set(data.map((m) => m.keyName).filter(Boolean)),
              ],
              fieldType: "select",
            };
          } else if (discount?.config?.fieldType === "INPUT_VALUE") {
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

          return this.mapDiscount({
            ...discount,
            ...newvalue,
            productId: firstMapping?.productId ?? null,
            policyTypeIds: uniquePolicyTypeIds,
            product,
            policyTypes: discountPolicyTypes,
          });
        }),
      );

      return {
        items,
        total,
        page: parsedPage,
        totalPages: Math.ceil(total / parsedLimit),
        limit: parsedLimit,
      };
    } catch (error) {
      this.logger.error(
        {
          action: "LIST_GENERAL_DISCOUNT_ERROR",
          error: error.message,
          stack: error.stack,
          filters,
          page,
          limit,
        },
        "Error occurred while listing general discount",
      );
      throw error;
    }
  }

  //   async updateGeneralDiscount(
  //     id: string,
  //     dto: UpdateGeneralDiscountDto,
  //     meta?: any,
  //   ) {
  //     try {
  //       const existing = await this.repo.findFirst<GeneralDiscount>(
  //         "generalDiscount",
  //         {
  //           id,
  //           isDeleted: false,
  //         },
  //       );

  //       if (!existing) {
  //         this.logger.warn(
  //           { action: "UPDATE_DISCOUNT_NOT_FOUND", id },
  //           "Discount not found",
  //         );
  //         return ResponseFactory.notFound(
  //           ResponseMessages.GENERAL_DISCOUNT.NOT_FOUND,
  //         );
  //       }

  //       if (dto.name && dto.name !== existing.name) {
  //         const allWithName = await this.repo.findAll<GeneralDiscount>(
  //           "generalDiscount",
  //           {
  //             where: { name: dto.name, isDeleted: false },
  //           },
  //         );
  //         const duplicate = allWithName.find((d) => d.id !== id);
  //         if (duplicate) {
  //           this.logger.warn(
  //             { action: "UPDATE_DISCOUNT_DUPLICATE_NAME", name: dto.name },
  //             "Duplicate discount name found",
  //           );
  //           return ResponseFactory.conflict(
  //             ResponseMessages.GENERAL_DISCOUNT.ALREADY_EXISTS,
  //           );
  //         }
  //       }

  //        if (dto.productId) {
  //         const product = await this.repo.findFirst<GeneralKeyValueStore>(
  //           "generalKeyValueStore",
  //           { id: dto.productId, isDeleted: false },
  //         );
  //         if (!product) {
  //           this.logger.warn(
  //             { action: "UPDATE_COVERAGE_PRODUCT_NOT_FOUND", productId: dto.productId },
  //             "Product not found",
  //           );
  //           return ResponseFactory.notFound(
  //             ResponseMessages.GENERAL_COVERAGE.PRODUCT_NOT_FOUND,
  //           );
  //         }
  //       }

  //       // ── 4. Validate new policyTypeIds if provided ────────────────────────────
  //       if (dto.policyTypeIds?.length) {
  //         const policyTypes = await this.repo.findAll<GeneralKeyValueStore>(
  //           "generalKeyValueStore",
  //           { where: { id: { in: dto.policyTypeIds }, isDeleted: false } },
  //         );
  //         if (policyTypes.length !== dto.policyTypeIds.length) {
  //           const missingIds = dto.policyTypeIds.filter(
  //             (pid) => !policyTypes.map((p) => p.id).includes(pid),
  //           );
  //           this.logger.warn(
  //             { action: "UPDATE_COVERAGE_POLICY_NOT_FOUND", missingIds },
  //             "One or more policy types not found",
  //           );
  //           return ResponseFactory.notFound(
  //             ResponseMessages.GENERAL_COVERAGE.POLICY_NOTFOUND,
  //           );
  //         }
  //       }

  //       const updatedDiscount = await this.repo.update<
  //         GeneralDiscount,
  //         Partial<GeneralDiscount>
  //       >(
  //         "generalDiscount",
  //         { id },
  //         {
  //           name: dto.name ?? existing.name,
  //           description: dto.description ?? existing.description,
  //           maxLimit: dto.maxLimit ?? existing.maxLimit,
  //           autoApply: dto.autoApply ?? existing.autoApply,
  //           mandatory: dto.mandatory ?? existing.mandatory,
  //           isActive: dto.isActive ?? existing.isActive,
  //           updatedAt: new Date(),
  //           updatedBy: meta?.createdBy,
  //         },
  //       );

  //       // if (dto.productId || dto.policyTypeIds?.length) {
  //       //   const mapping = await this.repo.findFirst<GeneralProductDiscountMap>(
  //       //     "generalProductDiscountMap",
  //       //     { discountId: id },
  //       //   );

  //       //   if (!mapping) {
  //       //     this.logger.warn({ action: "UPDATE_DISCOUNT_MAPPING_NOT_FOUND", id });
  //       //     return ResponseFactory.notFound(
  //       //       ResponseMessages.GENERAL_DISCOUNT.NOT_FOUND,
  //       //     );
  //       //   }

  //       //   const dataToUpdate: Partial<GeneralProductDiscountMap> = {};

  //       //   if (dto.productId) {
  //       //     this.logger.warn({
  //       //       action: "UPDATE_DISCOUNT_PRODUCT_NOT_FOUND",
  //       //       id,
  //       //       productId: dto.productId,
  //       //     });
  //       //     const product = await this.repo.findFirst<GeneralKeyValueStore>(
  //       //       "generalKeyValueStore",
  //       //       { id: dto.productId, isDeleted: false },
  //       //     );
  //       //     if (!product)
  //       //       return ResponseFactory.notFound(
  //       //         ResponseMessages.GENERAL_DISCOUNT.PRODUCT_NOT_FOUND,
  //       //       );
  //       //     dataToUpdate.productId = product.id;
  //       //   }

  //       //   if (dto.policyTypeId) {
  //       //     this.logger.warn({
  //       //       action: "UPDATE_DISCOUNT_POLICY_NOT_FOUND",
  //       //       id,
  //       //       policyTypeId: dto.policyTypeId,
  //       //     });
  //       //     const policyType = await this.repo.findFirst<GeneralKeyValueStore>(
  //       //       "generalKeyValueStore",
  //       //       { id: dto.policyTypeId, isDeleted: false },
  //       //     );
  //       //     if (!policyType)
  //       //       return ResponseFactory.notFound(
  //       //         ResponseMessages.GENERAL_DISCOUNT.POLICY_NOTFOUND,
  //       //       );
  //       //     dataToUpdate.policyTypeId = policyType.id;
  //       //   }

  //       //   await this.repo.update<
  //       //     GeneralProductDiscountMap,
  //       //     Partial<GeneralProductDiscountMap>
  //       //   >("generalProductDiscountMap", { id: mapping.id }, dataToUpdate);
  //       // }
  //       // this.logger.info(
  //       //   { action: "UPDATE_DISCOUNT_SUCCESS", id },
  //       //   "Discount updated successfully",
  //       // );

  //       // ── Replace mappings if productId or policyTypeIds provided ───────────
  // if (dto.productId || dto.policyTypeIds?.length) {
  //   await this.repo.runInTransaction(async (prisma) => {
  //     // 1. Get existing mappings
  //     const existingMappings: GeneralProductDiscountMap[] =
  //       await prisma.generalProductDiscountMap.findMany({
  //         where: { discountId: id, isDeleted: false },
  //       });

  //     // 2. Resolve productId
  //     const resolvedProductId =
  //       dto.productId ??
  //       (existingMappings.length ? existingMappings[0].productId : null);

  //     // 3. Resolve policyTypeIds
  //     const resolvedPolicyTypeIds = dto.policyTypeIds?.length
  //       ? dto.policyTypeIds
  //       : [...new Set(existingMappings.map((m) => m.policyTypeId))];

  //     if (!resolvedProductId || !resolvedPolicyTypeIds.length) {
  //       return; // Nothing to update
  //     }

  //     // 4. Validate product
  //     const product = await prisma.generalKeyValueStore.findFirst({
  //       where: { id: resolvedProductId, isDeleted: false },
  //     });

  //     if (!product) {
  //       throw new Error("Product not found");
  //     }

  //     // 5. Validate policy types
  //     const policyTypes = await prisma.generalKeyValueStore.findMany({
  //       where: {
  //         id: { in: resolvedPolicyTypeIds },
  //         isDeleted: false,
  //       },
  //     });

  //     if (policyTypes.length !== resolvedPolicyTypeIds.length) {
  //       throw new Error("One or more policy types not found");
  //     }

  //     // 6. Soft delete existing mappings
  //     await prisma.generalProductDiscountMap.updateMany({
  //       where: { discountId: id, isDeleted: false },
  //       data: {
  //         isDeleted: true,
  //         updatedAt: new Date(),
  //         updatedBy: meta?.createdBy,
  //       },
  //     });

  //     // 7. Create new mappings (productId × policyTypeIds)
  //     const newMappings = resolvedPolicyTypeIds.map((policyTypeId) => ({
  //       productId: resolvedProductId,
  //       discountId: id,
  //       policyTypeId,
  //     }));

  //     await prisma.generalProductDiscountMap.createMany({
  //       data: newMappings,
  //       skipDuplicates: true,
  //     });
  //   });
  // }

  // this.logger.info(
  //   {
  //     action: "UPDATE_DISCOUNT_SUCCESS",
  //     discountId: id,
  //     mappingsUpdated: !!(dto.productId || dto.policyTypeIds?.length),
  //   },
  //   "Discount updated successfully",
  // );

  //       await this.auditHelper
  //         .log({
  //           entityTypeId: "generalDiscount",
  //           entityId: id,
  //           actionDesc: "UPDATE",
  //           sourceService: "master-management-svc",
  //           severity: "INFO",
  //           fullBeforeData: existing,
  //           fullAfterData: updatedDiscount,
  //           requestId: meta?.requestId,
  //           correlationId: meta?.correlationId,
  //           ipAddress: meta?.ipAddress,
  //           userAgent: meta?.userAgent,
  //           performedByName: meta?.username,
  //           performedBy: meta?.createdBy,
  //           eventCategory: "DOMAIN",
  //         })
  //         .catch((err) =>
  //           this.logger.error({ action: "AUDIT_LOG_FAILED", error: err.message }),
  //         );
  //       return this.mapDiscount(updatedDiscount);
  //     } catch (error) {
  //       this.logger.error(
  //         {
  //           action: "UPDATE_DISCOUNT_ERROR",
  //           id,
  //           error: error.message,
  //           stack: error.stack,
  //         },
  //         "Error occurred while updating discount",
  //       );

  //       await this.auditHelper
  //         .log({
  //           entityTypeId: "generalDiscount",
  //           entityId: id,
  //           actionDesc: "UPDATE",
  //           sourceService: "master-management-svc",
  //           severity: "ERROR",
  //           metadata: { error: error.message, stack: error.stack },
  //           requestId: meta?.requestId,
  //           correlationId: meta?.correlationId,
  //           ipAddress: meta?.ipAddress,
  //           userAgent: meta?.userAgent,
  //           performedByName: meta?.username,
  //           performedBy: meta?.createdBy,
  //           eventCategory: "DOMAIN",
  //         })
  //         .catch((err) =>
  //           this.logger.error({ action: "AUDIT_LOG_FAILED", error: err.message }),
  //         );

  //       throw error;
  //     }
  //   }

  async updateGeneralDiscount(
    id: string,
    dto: UpdateGeneralDiscountDto,
    meta?: any,
  ) {
    try {
      const existing = await this.repo.findFirst<GeneralDiscount>(
        "generalDiscount",
        { id, isDeleted: false },
      );

      if (!existing) {
        this.logger.warn(
          { action: "UPDATE_DISCOUNT_NOT_FOUND", id },
          "Discount not found",
        );
        return ResponseFactory.notFound(
          ResponseMessages.GENERAL_DISCOUNT.NOT_FOUND,
        );
      }

      // ── Duplicate name check ─────────────────────────────
      if (dto.name && dto.name !== existing.name) {
        const duplicate = await this.repo.findFirst<GeneralDiscount>(
          "generalDiscount",
          { name: dto.name, isDeleted: false },
        );

        if (duplicate && duplicate.id !== id) {
          return ResponseFactory.conflict(
            ResponseMessages.GENERAL_DISCOUNT.ALREADY_EXISTS,
          );
        }
      }

      // ── Validate productId ───────────────────────────────
      if (dto.productId) {
        const product = await this.repo.findFirst<GeneralKeyValueStore>(
          "generalKeyValueStore",
          { id: dto.productId, isDeleted: false },
        );

        if (!product) {
          return ResponseFactory.notFound(
            ResponseMessages.GENERAL_DISCOUNT.PRODUCT_NOT_FOUND,
          );
        }
      }

      // ── Validate policyTypeIds ───────────────────────────
      if (dto.policyTypeIds?.length) {
        const policyTypes = await this.repo.findAll<GeneralKeyValueStore>(
          "generalKeyValueStore",
          {
            where: { id: { in: dto.policyTypeIds }, isDeleted: false },
          },
        );

        if (policyTypes.length !== dto.policyTypeIds.length) {
          return ResponseFactory.notFound(
            ResponseMessages.GENERAL_DISCOUNT.POLICY_NOTFOUND,
          );
        }
      }

      // ── Update main entity ───────────────────────────────
      const updatedDiscount = await this.repo.update<
        GeneralDiscount,
        Partial<GeneralDiscount>
      >(
        "generalDiscount",
        { id },
        {
          name: dto.name ?? existing.name,
          description: dto.description ?? existing.description,
          maxLimit: dto.maxLimit ?? existing.maxLimit,
          autoApply: dto.autoApply ?? existing.autoApply,
          mandatory: dto.mandatory ?? existing.mandatory,
          isActive: dto.isActive ?? existing.isActive,
          updatedAt: new Date(),
          updatedBy: meta?.createdBy,
          isPreviousPolicy:
            dto.isPreviousPolicy ?? existing.isPreviousPolicy ?? false,
        },
      );

      // ── Replace mappings (FIXED) ─────────────────────────
      if (dto.productId || dto.policyTypeIds?.length) {
        await this.repo.runInTransaction(async (prisma) => {
          const existingMappings: GeneralProductDiscountMap[] =
            await prisma.generalProductDiscountMap.findMany({
              where: { discountId: id, isDeleted: false },
            });

          // ✅ Resolve productId
          const resolvedProductId =
            dto.productId ?? existingMappings?.[0]?.productId;

          if (!resolvedProductId) {
            throw new Error("ProductId is required for mapping");
          }

          // ✅ Resolve policyTypeIds
          const resolvedPolicyTypeIds = dto.policyTypeIds?.length
            ? dto.policyTypeIds
            : [...new Set(existingMappings.map((m) => m.policyTypeId))];

          if (!resolvedPolicyTypeIds.length) {
            throw new Error("At least one policyTypeId is required");
          }

          // ✅ Validate again inside transaction (safe)
          const product = await prisma.generalKeyValueStore.findFirst({
            where: { id: resolvedProductId, isDeleted: false },
          });

          if (!product) {
            throw new Error("Product not found");
          }

          const policyTypes = await prisma.generalKeyValueStore.findMany({
            where: {
              id: { in: resolvedPolicyTypeIds },
              isDeleted: false,
            },
          });

          if (policyTypes.length !== resolvedPolicyTypeIds.length) {
            throw new Error("Invalid policyTypeIds");
          }

          // ✅ Soft delete old mappings
          await prisma.generalProductDiscountMap.updateMany({
            where: { discountId: id, isDeleted: false },
            data: {
              isDeleted: true,
              updatedAt: new Date(),
              updatedBy: meta?.createdBy,
            },
          });

          // ✅ Create new mappings (ONE product × MANY policies)
          const newMappings = resolvedPolicyTypeIds.map((policyTypeId) => ({
            productId: resolvedProductId,
            discountId: id,
            policyTypeId,
          }));

          await prisma.generalProductDiscountMap.createMany({
            data: newMappings,
            skipDuplicates: true,
          });
        });
      }

      this.logger.info(
        { action: "UPDATE_DISCOUNT_SUCCESS", id },
        "Discount updated successfully",
      );

      await this.auditHelper.log({
        entityTypeId: "generalDiscount",
        entityId: id,
        actionDesc: "UPDATE",
        sourceService: "master-management-svc",
        severity: "INFO",
        fullBeforeData: existing,
        fullAfterData: updatedDiscount,
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
        performedByName: meta?.username,
        performedBy: meta?.createdBy,
        eventCategory: "DOMAIN",
      });

      const rawUpdate = await this.getRawDiscountById(id);
      return this.mapDiscount(this.normalizeDiscount(rawUpdate));
    } catch (error) {
      this.logger.error(
        {
          action: "UPDATE_DISCOUNT_ERROR",
          id,
          error: error.message,
        },
        "Error occurred while updating discount",
      );

      throw error;
    }
  }

  async deleteGeneralDiscount(ids: string[] | string, meta?: any) {
    try {
      const idArray = Array.isArray(ids)
        ? ids.filter(Boolean)
        : [ids].filter(Boolean);

      const existingDiscounts = await this.repo.findAll<GeneralDiscount>(
        "generalDiscount",
        { where: { id: { in: idArray }, isDeleted: false } },
      );

      if (!existingDiscounts.length) {
        return ResponseFactory.notFound(
          "No active discounts found for the given IDs.",
        );
      }

      const foundIds = existingDiscounts.map((d) => d.id);
      const notFoundIds = idArray.filter((id) => !foundIds.includes(id));

      if (notFoundIds.length > 0) {
        return ResponseFactory.notFound(
          `Discounts with IDs ${notFoundIds.join(", ")} not found or already deleted.`,
        );
      }

      await this.repo.updateMany(
        "generalProductDiscountMap",
        { discountId: { in: foundIds } },
        { isDeleted: true, updatedAt: new Date() },
      );

      await this.repo.updateMany(
        "generalDiscount",
        { id: { in: foundIds } },
        {
          isDeleted: true,
          isActive: false,
          deletedAt: new Date(),
          deletedBy: meta?.createdBy,
        },
      );
      this.logger.info(
        {
          action: "DELETE_DISCOUNT_SUCCESS",
          deletedCount: foundIds.length,
          ids: foundIds,
        },
        "Discount(s) deleted successfully",
      );

      await this.auditHelper
        .log({
          entityTypeId: "generalDiscount",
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
          entityTypeId: "generalDiscount",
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
