import { Inject, Injectable } from "@nestjs/common";
import {
  UpdateGeneralKeyValueCategoryDto,
  CreateGeneralKeyValueCategoryDto,
} from "./dto/general-key-value-category.dto";
import { PrismaService } from "../../prisma/prisma.service";
import { buildQueryOptions } from "@app/shared/utils/query-utils";
import { RepositoryService } from "@app/shared/repositories/prisma.respository";
import {
  GeneralCategoryRelation,
  GeneralKeyValueCategory,
  KeyValueNode,
  GeneralKeyValueStoreRecord,
} from "./interface/general-key-value-category.interface";
import { ResponseMessages } from "@app/shared/utils/response-messages";
import { ResponseFactory } from "@app/shared";
import { AuditPublisher } from "@app/shared/audit-log/audit-publisher";
import type { Logger } from "pino";

@Injectable()
export class GeneralKeyValueCategoryService {
  private nodeCache = new Map<string, KeyValueNode[]>();

  constructor(
    private readonly repo: RepositoryService,
    private readonly prisma: PrismaService,
    private readonly auditHelper: AuditPublisher,
    @Inject("LOGGER") private readonly logger: Logger
  ) {}

  async createGeneralKeyValueCategory(
    payload: { meta?: any } & CreateGeneralKeyValueCategoryDto
  ) {
    const { meta, ...dto } = payload;
    try {
      const existingCategory =
        await this.repo.findFirst<GeneralKeyValueCategory>(
          "generalKeyValueCategory",
          { categoryName: dto.categoryName, isDeleted: false }
        );

      if (existingCategory) {
        this.logger.warn(
          {
            action: "CREATE_CATEGORY_DUPLICATE",
            categoryName: dto.categoryName,
          },
          `Category "${dto.categoryName}" already exists`
        );
        return ResponseFactory.conflict(
          ResponseMessages.CATEGORY.ALREADY_EXISTS
        );
      }
      const newCategory = await this.repo.create<
        GeneralKeyValueCategory,
        Partial<GeneralKeyValueCategory>
      >("generalKeyValueCategory", {
        categoryName: dto.categoryName,
        code: dto.code,
        description: dto.description,
        isActive: dto.isActive ?? true,
        createdBy: meta?.createdBy,
      });
      this.logger.info(
        { action: "CREATE_CATEGORY_SUCCESS", categoryId: newCategory.id },
        `Category "${dto.categoryName}" created successfully`
      );

      if (dto.parentCategoryId) {
        if (dto.parentCategoryId === newCategory.id) {
          this.logger.warn(
            {
              action: "CREATE_CATEGORY_SELF_PARENT",
              categoryId: newCategory.id,
            },
            "Category cannot be its own parent"
          );

          return ResponseFactory.conflict(
            ResponseMessages.CATEGORY.SELF_PARENT
          );
        }

        const parentExists = await this.repo.findFirst<GeneralKeyValueCategory>(
          "generalKeyValueCategory",
          { id: dto.parentCategoryId, isDeleted: false }
        );

        if (!parentExists) {
          this.logger.warn(
            {
              action: "CREATE_CATEGORY_PARENT_NOT_FOUND",
              parentCategoryId: dto.parentCategoryId,
            },
            `Parent category ID ${dto.parentCategoryId} not found`
          );

          return ResponseFactory.notFound(ResponseMessages.CATEGORY.NOT_FOUND);
        }

        const descendants: string[] = [];
        const queue: string[] = [newCategory.id];

        while (queue.length > 0) {
          const currentId = queue.shift()!;
          const children = await this.repo.findAll<GeneralCategoryRelation>(
            "generalCategoryRelation",
            { where: { parentCategoryId: currentId, isActive: true } }
          );

          for (const child of children) {
            if (!descendants.includes(child.childCategoryId)) {
              descendants.push(child.childCategoryId);
              queue.push(child.childCategoryId);
            }
          }
        }

        if (descendants.includes(dto.parentCategoryId)) {
          this.logger.error(
            {
              action: "CREATE_CATEGORY_CIRCULAR_RELATION",
              categoryId: newCategory.id,
              parentCategoryId: dto.parentCategoryId,
            },
            "Circular relation detected between category and parent"
          );
          return ResponseFactory.conflict(
            ResponseMessages.CATEGORY.CIRCULAR_RELATION
          );
        }
        await this.repo.create<
          GeneralCategoryRelation,
          Partial<GeneralCategoryRelation>
        >("generalCategoryRelation", {
          childCategoryId: newCategory.id,
          parentCategoryId: dto.parentCategoryId,
          isActive: true,
          createdBy: meta?.createdBy,
        });
      }
      await this.auditHelper
        .log({
          entityTypeId: 'generalKeyValueCategory',
          entityId: newCategory.id,
          actionDesc: "CREATE",
          sourceService: 'master-management-svc',
          severity: "INFO",
          deltaData: newCategory,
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
      return newCategory;
    } catch (error) {
      this.logger.error(
        { action: "CREATE_CATEGORY_ERROR", error: error.message },
        "Failed to create category"
      );
      await this.auditHelper
        .log({
          entityTypeId: 'generalKeyValueCategory',
          actionDesc: "CREATE",
          sourceService: 'master-management-svc',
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

  async getGeneralKeyValueCategory(id: string, meta?: any) {
    try {
      const category = await this.repo.findActiveById<GeneralKeyValueCategory>(
        "generalKeyValueCategory",
        id
      );

      if (!category) {
        return ResponseFactory.notFound(ResponseMessages.CATEGORY.NOT_FOUND);
      }

      const parentRelation = await this.repo.findFirst<GeneralCategoryRelation>(
        "generalCategoryRelation",
        { childCategoryId: id, isActive: true, isDeleted: false }
      );

      let parentCategory: GeneralKeyValueCategory | null = null;

      if (parentRelation && parentRelation.parentCategoryId !== id) {
        parentCategory = await this.repo.findFirst<GeneralKeyValueCategory>(
          "generalKeyValueCategory",
          { id: parentRelation.parentCategoryId, isDeleted: false }
        );
      }
      const childRelations = await this.repo.findAll<GeneralCategoryRelation>(
        "generalCategoryRelation",
        { where: { parentCategoryId: id, isActive: true, isDeleted: false } }
      );

      const children = await Promise.all(
        childRelations.map((rel) =>
          this.repo.findFirst<GeneralKeyValueCategory>(
            "generalKeyValueCategory",
            { id: rel.childCategoryId, isDeleted: false }
          )
        )
      );

      const result = {
        id: category.id,
        categoryName: category.categoryName,
        code: category.code,
        description: category.description,
        isActive: category.isActive,
        isDeleted: category.isDeleted,
        createdAt: category.createdAt?.toISOString?.() || "",
        updatedAt: category.updatedAt?.toISOString?.() || "",
        parentCategoryId: parentCategory?.id || null,
        parent: parentCategory
          ? {
            id: parentCategory.id,
            categoryName: parentCategory.categoryName,
          }
          : null,
        children: children.map((c) => ({
          id: c?.id,
          categoryName: c?.categoryName,
        })),
      };
      this.logger.info(
        {
          action: "GET_GENERAL_KEY_VALUE_CATEGORY_SUCCESS",
          categoryId: id,
        },
        "Successfully fetched general key value category details"
      );
      if (meta?.authorization) {
        await this.auditHelper.log({
          entityTypeId: 'generalKeyValueCategory',
          entityId: id,
          actionDesc: "VIEW",
          sourceService: 'master-management-svc',
          severity: "INFO",
          deltaData: result,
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
      return result;
    } catch (error) {
      this.logger.error(
        {
          action: "VIEW",
          financerId: id,
          error: error.message,
          stack: error.stack,
        },
        "Error fetching general key value category details"
      );
      if (meta?.authorization) {
        await this.auditHelper.log({
          entityTypeId: 'generalKeyValueCategory',
          actionDesc: "VIEW",
          sourceService: 'master-management-svc',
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

 async listGeneralKeyValueCategory(pagination: {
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
    } = pagination;

    const { parentCategoryId, ...otherFilters } = filters;
    let childIds: string[] | undefined;

    // Handle parent category filter
    if (parentCategoryId) {
      const parentRelations = await this.repo.findAll<GeneralCategoryRelation>(
        "generalCategoryRelation",
        { where: { parentCategoryId, isActive: true, isDeleted: false } }
      );

      childIds = parentRelations.map((r) => r.childCategoryId);
      if (childIds.length === 0) {
        return { items: [], total: 0, page, totalPages: 0, limit };
      }
    }

    // Build query options
    const { where, orderBy, take, skip, select } = buildQueryOptions({
      entityName: "generalKeyValueCategory",
      filters: otherFilters,
      searchTerm,
      sortBy,
      sortOrder,
      page,
      limit,
      dropdown,
      deletedField: "isDeleted",
    });

    where.isDeleted = false;
    if (childIds) {
      where.id = { in: childIds };
    }

    const query: any = { where, orderBy };
    if (select && Object.keys(select).length > 0) query.select = select;
    if (!dropdown) {
      if (take) query.take = take;
      if (skip) query.skip = skip;
    }

    // Fetch items and total count
    const [items, total] = await Promise.all([
      this.repo.findAll<GeneralKeyValueCategory>("generalKeyValueCategory", query),
      this.repo.count<GeneralKeyValueCategory>("generalKeyValueCategory", where),
    ]);

    // Handle dropdown case
    if (dropdown) {
      return {
        items: items.map((i) => ({
          id: i.id,
          categoryName: i.categoryName,
          code: i.code,
        })),
        total,
        page,
        totalPages: Math.ceil(total / limit),
        limit,
      };
    }

    const itemIds = items.map((i) => i.id);

    const [parentRelations, childRelations] = await Promise.all([
      this.repo.findAll<GeneralCategoryRelation>(
        "generalCategoryRelation",
        {
          where: {
            childCategoryId: { in: itemIds },  
            isDeleted: false,
          },
        }
      ),
      this.repo.findAll<GeneralCategoryRelation>(
        "generalCategoryRelation",
        {
          where: {
            parentCategoryId: { in: itemIds },  
            isDeleted: false,
          },
        }
      ),
    ]);

    // Extract unique category IDs
    const parentIds = [...new Set(parentRelations.map((r) => r.parentCategoryId))];
    const childCategoryIds = [...new Set(childRelations.map((r) => r.childCategoryId))];

    // Fetch all parent and child categories in parallel
    const [parentCategories, childCategories] = await Promise.all([
      parentIds.length > 0
        ? this.repo.findAll<GeneralKeyValueCategory>(
            "generalKeyValueCategory",
            { where: { id: { in: parentIds }, isDeleted: false } }
          )
        : Promise.resolve([]),
      childCategoryIds.length > 0
        ? this.repo.findAll<GeneralKeyValueCategory>(
            "generalKeyValueCategory",
            { where: { id: { in: childCategoryIds }, isDeleted: false } }
          )
        : Promise.resolve([]),
    ]);

    const parentMap = new Map(
      parentCategories.map((p) => [p.id, p])
    );
    const childMap = new Map(
      childCategories.map((c) => [c.id, c])
    );

    // Group child relations by parent ID
    const childRelationsByParent = childRelations.reduce((acc, rel) => {
      if (!acc[rel.parentCategoryId]) {
        acc[rel.parentCategoryId] = [];
      }
      acc[rel.parentCategoryId].push(rel);
      return acc;
    }, {} as Record<string, GeneralCategoryRelation[]>);

    const itemsWithRelations = items.map((item) => {
      const relation = parentRelations.find((r) => r.childCategoryId === item.id);
      const parent = relation ? parentMap.get(relation.parentCategoryId) : null;

      const itemChildRelations = childRelationsByParent[item.id] || [];
      const children = itemChildRelations
        .map((rel) => childMap.get(rel.childCategoryId))
        .filter((c): c is GeneralKeyValueCategory => c !== undefined)
        .map((c) => ({
          id: c.id,
          categoryName: c.categoryName,
        }));

      return {
        ...item,
        parentCategoryId: parent?.id || null,
        parent: parent
          ? { id: parent.id, categoryName: parent.categoryName }
          : null,
        children,
      };
    });

    return {
      items: itemsWithRelations,
      total,
      page,
      totalPages: Math.ceil(total / limit),
      limit,
    };
  } catch (error) {
    this.logger.error(
      {
        action: "LIST_GENERAL_KEY_VALUE_CATEGORY_ERROR",
        error: error.message,
        stack: error.stack,
      },
      "Error occurred while listing general key value category"
    );
    throw error;
  }
}

  async updateGeneralKeyValueCategory(
    id: string,
    dto: UpdateGeneralKeyValueCategoryDto,
    meta?: any
  ) {
    try {
      const existing = await this.repo.findFirst<GeneralKeyValueCategory>(
        "generalKeyValueCategory",
        { id, isDeleted: false }
      );

      if (!existing) {
        this.logger.warn(
          {
            action: "UPDATE_GENERAL_KEY_VALUE_CATEGORY_NOT_FOUND",
            financerId: id,
          },
          "General key value category not found for update"
        );
        return ResponseFactory.notFound(ResponseMessages.CATEGORY.NOT_FOUND);
      }

      if (dto.categoryName && dto.categoryName !== existing.categoryName) {
        const duplicate = await this.repo.findFirst<GeneralKeyValueCategory>(
          "generalKeyValueCategory",
          { categoryName: dto.categoryName, isDeleted: false }
        );
        if (duplicate) {
          this.logger.warn(
            {
              action: "UPDATE_CATEGORY_DUPLICATE",
              categoryName: dto.categoryName,
            },
            `Category name "${dto.categoryName}" already exists`
          );
          return ResponseFactory.conflict(
            ResponseMessages.CATEGORY.ALREADY_EXISTS
          );
        }
      }

      if (dto.parentCategoryId) {
        if (dto.parentCategoryId === id) {
          this.logger.warn(
            { action: "UPDATE_CATEGORY_SELF_PARENT", categoryId: id },
            "Category cannot be its own parent"
          );
          return ResponseFactory.conflict(
            ResponseMessages.CATEGORY.SELF_PARENT
          );
        }

        const parentExists = await this.repo.findFirst<GeneralKeyValueCategory>(
          "generalKeyValueCategory",
          { id: dto.parentCategoryId, isDeleted: false }
        );

        if (!parentExists) {
          this.logger.warn(
            {
              action: "UPDATE_CATEGORY_PARENT_NOT_FOUND",
              parentCategoryId: dto.parentCategoryId,
            },
            "Parent category not found"
          );
          return ResponseFactory.notFound(ResponseMessages.CATEGORY.NOT_FOUND);
        }

        const descendants: string[] = [];
        const queue: string[] = [id];

        while (queue.length > 0) {
          const current = queue.shift()!;
          const children = await this.repo.findAll<GeneralCategoryRelation>(
            "generalCategoryRelation",
            { where: { parentCategoryId: current, isActive: true } }
          );

          for (const child of children) {
            if (!descendants.includes(child.childCategoryId)) {
              descendants.push(child.childCategoryId);
              queue.push(child.childCategoryId);
            }
          }
        }

        if (descendants.includes(dto.parentCategoryId)) {
          this.logger.error(
            { action: "UPDATE_CATEGORY_CIRCULAR_RELATION", categoryId: id },
            "Circular relation detected between category and parent"
          );
          return ResponseFactory.conflict(
            ResponseMessages.CATEGORY.CIRCULAR_RELATION
          );
        }

        const existingRelation =
          await this.repo.findFirst<GeneralCategoryRelation>(
            "generalCategoryRelation",
            { childCategoryId: id, isActive: true }
          );

        if (existingRelation) {
          await this.repo.update<
            GeneralCategoryRelation,
            Partial<GeneralCategoryRelation>
          >(
            "generalCategoryRelation",
            { childCategoryId: id },
            { parentCategoryId: dto.parentCategoryId }
          );
        } else {
          await this.repo.create<
            GeneralCategoryRelation,
            Partial<GeneralCategoryRelation>
          >("generalCategoryRelation", {
            childCategoryId: id,
            parentCategoryId: dto.parentCategoryId,
            isActive: true,
          });
          this.logger.info(
            {
              action: "CREATE_CATEGORY_RELATION_SUCCESS",
              childCategoryId: id,
              parentCategoryId: dto.parentCategoryId,
            },
            "Created new parent-child category relation"
          );
        }
      }
      const updated = await this.repo.update<
        GeneralKeyValueCategory,
        Partial<GeneralKeyValueCategory>
      >(
        "generalKeyValueCategory",
        { id },
        {
          categoryName: dto.categoryName ?? existing.categoryName,
          description: dto.description ?? existing.description,
          code: dto.code ?? existing.code,
          isActive: dto.isActive ?? existing.isActive,
          updatedAt: new Date(),
          updateBy: meta?.updatedBy,
        }
      );
      this.logger.info(
        { action: "UPDATE_CATEGORY_SUCCESS", categoryId: updated.id },
        `Category "${updated.categoryName}" updated successfully`
      );
      await this.auditHelper
        .log({
          entityTypeId: 'generalKeyValueCategory',
          entityId: updated.id,
          actionDesc: "UPDATE",
          sourceService: 'master-management-svc',
          severity: "INFO",
          fullBeforeData: existing,
          fullAfterData: {
            ...updated,
          },
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedBy: meta?.createdBy,
          performedByName: meta?.username,
          eventCategory: 'DOMAIN',
        })
        .catch((err) =>
          this.logger.error({ action: "AUDIT_LOG_FAILED", error: err.message })
        );
      return updated;
    } catch (error) {
      this.logger.error(
        { action: "UPDATE_CATEGORY_ERROR", error: error.message },
        "Failed to update category"
      );
      await this.auditHelper
        .log({
          entityTypeId: 'generalKeyValueCategory',
          actionDesc: "UPDATE",
          sourceService: 'master-management-svc',
          severity: "ERROR",
          metadata: { error: error.message, stack: error.stack },
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedBy: meta?.createdBy,
          performedByName: meta?.username,
          eventCategory: 'DOMAIN',
        })
        .catch((err) =>
          this.logger.error({ action: "AUDIT_LOG_FAILED", error: err.message })
        );
      throw error;
    }
  }

  async deleteGeneralkeyValueCategory(ids: string[] | string, meta?: any) {
    try {
      const idArray = Array.isArray(ids)
        ? ids.filter(Boolean)
        : [ids].filter(Boolean);

      const existingCategories =
        await this.repo.findAll<GeneralKeyValueCategory>(
          "generalKeyValueCategory",
          { where: { id: { in: idArray }, isDeleted: false } }
        );

      if (!existingCategories.length) {
        return ResponseFactory.notFound(
          "No active categories found for the given IDs."
        );
      }

      const foundIds = existingCategories.map((cat) => cat.id);
      const notFoundIds = idArray.filter((id) => !foundIds.includes(id));

      if (notFoundIds.length > 0) {
        this.logger.warn(
          {
            action: "DELETE_GENERAL_KEY_VALUE_CATEGORY_PARTIAL_NOT_FOUND",
            notFoundIds,
          },
          `Some key value category not found: ${notFoundIds.join(", ")}`
        );

        return ResponseFactory.notFound(
          `Categories with IDs ${notFoundIds.join(", ")} not found or already deleted.`
        );
      }

      const mappedStores = await this.repo.findAll<{ categoryId: string }>(
        "generalKeyValueStore",
        {
          where: { categoryId: { in: foundIds }, isDeleted: false },
          select: { categoryId: true },
        }
      );

      if (mappedStores.length > 0) {
        const mappedIds = [
          ...new Set(mappedStores.map((store) => store.categoryId)),
        ];
        return ResponseFactory.conflict(
          `Cannot delete categories with IDs ${mappedIds.join(", ")} — they are linked to key-value stores.`
        );
      }

      await this.repo.updateMany(
        "generalCategoryRelation",
        {
          OR: [
            { parentCategoryId: { in: foundIds } },
            { childCategoryId: { in: foundIds } },
          ],
        },
        {
          isDeleted: true,
          isActive: false,
          deletedAt: new Date(),
          deletedBy: meta?.createdBy,
        }
      );
      this.logger.info(
        {
          action: "DELETE_GENERAL_KEY_VALUE_CATEGORY_SUCCESS",
          deletedIds: foundIds,
        },
        "key value category soft deleted successfully"
      );

      await this.repo.updateMany(
        "generalKeyValueCategory",
        { id: { in: foundIds } },
        {
          isDeleted: true,
          isActive: false,
          deletedAt: new Date(),
          deletedBy: meta?.createdBy,
        }
      );
      this.logger.info(
        {
          action: "DELETE_GENERAL_KEY_VALUE_CATEGORY_SUCCESS",
          deletedIds: foundIds,
        },
        "General key value category(s) soft deleted successfully"
      );
      await this.auditHelper
        .log({
          entityTypeId: 'generalKeyValueCategory',
          entityId: foundIds.join(","),
          actionDesc: "DELETE",
          sourceService: 'master-management-svc',
          severity: "INFO",
          deltaData: { deletedIds: foundIds },
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedBy: meta?.createdBy,
          performedByName: meta?.username,
          eventCategory: 'DOMAIN',
        })
        .catch((err) =>
          this.logger.error({ action: "AUDIT_LOG_FAILED", error: err.message })
        );
    } catch (error) {
      await this.auditHelper
        .log({
          entityTypeId: 'generalKeyValueCategory',
          entityId: Array.isArray(ids) ? ids.join(',') : ids,
          actionDesc: "DELETE",
          sourceService: 'master-management-svc',
          severity: "ERROR",
          metadata: { error: error.message, stack: error.stack },
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedBy: meta?.createdBy,
          performedByName: meta?.username,
          eventCategory: 'DOMAIN',
        })
        .catch((err) =>
          this.logger.error({ action: "AUDIT_LOG_FAILED", error: err.message })
        );
      throw error;
    }
  }

  async getGeneralKeyValueCategoryProduct(
    code: string,
    meta?: any,
    maxDepth: number = 999
  ) {
    const category = await this.repo.findFirst<GeneralKeyValueCategory>(
      "generalKeyValueCategory",
      { code, isActive: true, isDeleted: false },
      { id: true, code: true, categoryName: true }
    );

    if (!category) {
      return {
        success: false,
        message: "Category not found",
        data: null,
        meta: meta || {},
        statusCode: 404,
      };
    }

    const baseStores = await this.repo.findAll<GeneralKeyValueStoreRecord>(
      "generalKeyValueStore",
      {
        where: {
          categoryId: category.id,
          // parentKeyId: null,
          isActive: true,
          isDeleted: false,
        },
        orderBy: { sortOrder: "asc" },
      }
    );

    const childrenPromises = baseStores.map((store) =>
      this.getHierarchicalItem(store.id, maxDepth)
    );
    const childrenTrees = await Promise.all(childrenPromises);

    const result = {
      id: category.id,
      code: category.code,
      categoryName: category.categoryName,
      children: childrenTrees.flat(),
    };

    return result;
  }

  private async getHierarchicalItem(
    itemId: string,
    remainingDepth: number = 999
  ): Promise<KeyValueNode[]> {
    if (remainingDepth <= 0) return [];

    const cacheKey = `${itemId}:${remainingDepth}`;

    if (this.nodeCache.has(itemId)) {
      return this.nodeCache.get(itemId)!;
    }

    const record = (await this.repo.findFirst<GeneralKeyValueStoreRecord>(
      "generalKeyValueStore",
      {
        id: itemId,
      },
      {
        id: true,
        keyName: true,
        parentKeyId: true,
        categoryId: true,
        sortOrder: true,
      }
    ));

    if (!record) {
      this.nodeCache.set(itemId, []);
      return [];
    }

    const childRecords = await this.repo.findAll<GeneralKeyValueStoreRecord>(
      "generalKeyValueStore",
      {
        where: {
          parentKeyId: itemId,
          isActive: true,
          isDeleted: false,
        },
        orderBy: { sortOrder: "asc" },
      }
    );

    const childrenPromises = childRecords.map((childRecord) =>
      this.getHierarchicalItem(childRecord.id, remainingDepth - 1)
    );

    const childrenTrees = await Promise.all(childrenPromises);
    const children: KeyValueNode[] = childrenTrees.flat();

    const node: KeyValueNode = {
      id: record.id,
      keyName: record.keyName,
      parentKeyId: record.parentKeyId || null,
      categoryId: record.categoryId,
      sortOrder: record.sortOrder || 0,
      children,
    };

    this.nodeCache.set(cacheKey, [node]);
    return [node];
  }


}
