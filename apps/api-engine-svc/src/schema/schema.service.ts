import { RepositoryService } from "@app/shared/repositories/prisma.respository";
import { Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma-service/prisma.service";
import { CreateSchemaDto, UpdateSchemaDto } from "./dto/schema.dto";
import { ResponseFactory } from "@app/shared";
import { ResponseMessages } from "@app/shared/utils/response-messages";
import { buildQueryOptions } from "@app/shared/utils/query-utils";
import { DynamicGrpcValidationService } from "@app/shared/grpc/validation/dynamic-grpc-validation.service";
import { safe } from "@app/shared/utils/safe-execute";

@Injectable()
export class SchemaService {
  private readonly repo: RepositoryService;

  constructor(
    private readonly prisma: PrismaService,
    private readonly grpcValidator: DynamicGrpcValidationService
  ) {
    this.repo = new RepositoryService(prisma);
  }

  async createSchema(dto: CreateSchemaDto): Promise<any> {
    if (
      dto.effectiveTo &&
      new Date(dto.effectiveTo) <= new Date(dto.effectiveFrom)
    ) {
      return ResponseFactory.badRequest(
        "Effective To date must be after Effective From date"
      );
    }
    const product = await this.grpcValidator.verify(
      "masters",
      "GetGeneralKeyValueStore",
      { id: dto.gProductId },
      "general product type",
      { returnData: true }
    );
    if (dto.gSubProductId) {
      const subproduct = await this.grpcValidator.verify(
        "masters",
        "GetGeneralKeyValueStore",
        { id: dto.gSubProductId },
        "general product type",
        { returnData: true }
      );
      if (!subproduct) {
        return ResponseFactory.notFound("Invalid gProductId.");
      }
    }
    const existingSchema = await this.repo.findFirst("schema", {
      name: dto.name,
      gProductId: dto.gProductId,
      apiCategoryId: dto.apiCategoryId ?? null,
      schemaTypeId: dto.schemaTypeId,
      version: dto.version,
      isDeleted: false,
    });

    if (existingSchema) {
      return ResponseFactory.conflict(
        "A schema with the same combination already exists."
      );
    }
    const [schemaType, apiCategory, compatibilityMode] = await Promise.all([
      this.repo.findFirst("apiEngineKeyValueStore", {
        id: dto.schemaTypeId,
        isDeleted: false,
      }),
      dto.apiCategoryId
        ? this.repo.findFirst("apiEngineKeyValueStore", {
            id: dto.apiCategoryId,
            isDeleted: false,
          })
        : Promise.resolve(true),
      dto.compatibilityModeId
        ? this.repo.findFirst("apiEngineKeyValueStore", {
            id: dto.compatibilityModeId,
            isDeleted: false,
          })
        : Promise.resolve(true),
    ]);

    if (!product) {
      return ResponseFactory.notFound("Invalid gProductId.");
    }
    if (!compatibilityMode) {
      return ResponseFactory.notFound("Invalid compatibilityModeId.");
    }
    if (!schemaType) {
      return ResponseFactory.notFound("Invalid schemaTypeId.");
    }
    if (!apiCategory && dto.apiCategoryId) {
      return ResponseFactory.notFound("Invalid apiCategoryId.");
    }

    const newSchema = await this.repo.create("schema", {
      name: dto.name,
      apiCategoryId: dto.apiCategoryId ?? null,
      gProductId: dto.gProductId,
      gSubProductId: dto.gSubProductId,
      schemaTypeId: dto.schemaTypeId,
      version: dto.version,
      jsonSchema: dto.jsonSchema,
      compatibilityModeId: dto.compatibilityModeId,
      effectiveFrom: new Date(dto.effectiveFrom),
      effectiveTo: dto.effectiveTo ? new Date(dto.effectiveTo) : null,
      isActive: dto.isActive ?? true,
    });
    return newSchema;
  }

  async getSchema(id: string, meta?: any) {
    try {
      const field = await this.repo.findFirst<any>("schema", {
        id,
        isDeleted: false,
      });

      if (!field) {
        return ResponseFactory.notFound(ResponseMessages.SCHEMA.NOT_FOUND);
      }

      let apiCategory = null;
      if (field.apiCategoryId) {
        apiCategory = await this.repo.findFirst<any>("apiEngineKeyValueStore", {
          id: field.apiCategoryId,
          isDeleted: false,
        });

        if (!apiCategory) {
          return ResponseFactory.notFound(ResponseMessages.SCHEMA.NOT_FOUND);
        }
      }
      let compatibilityMode = null;
      if (field.compatibilityModeId) {
        compatibilityMode = await this.repo.findFirst<any>(
          "apiEngineKeyValueStore",
          {
            id: field.compatibilityModeId,
            isDeleted: false,
          }
        );

        if (!compatibilityMode) {
          return ResponseFactory.notFound(ResponseMessages.SCHEMA.NOT_FOUND);
        }
      }
      const schemaType = field.schemaTypeId
        ? await this.repo.findFirst<any>("apiEngineKeyValueStore", {
            id: field.schemaTypeId,
            isDeleted: false,
          })
        : null;
      if (!schemaType) {
        return ResponseFactory.notFound(ResponseMessages.SCHEMA.NOT_FOUND);
      }
      let product;
      try {
        product = await this.grpcValidator.verify(
          "masters",
          "GetGeneralKeyValueStore",
          { id: field.gProductId },
          "general product",
          { returnData: true }
        );
      } catch (err) {
        return ResponseFactory.notFound(ResponseMessages.SCHEMA.NOT_FOUND);
      }

      if (!product) {
        return ResponseFactory.notFound(ResponseMessages.SCHEMA.NOT_FOUND);
      }
      let subproduct: any = null;
      if (field.gSubProductId) {
        try {
          subproduct = await this.grpcValidator.verify(
            "masters",
            "GetGeneralKeyValueStore",
            { id: field.gSubProductId },
            "general sub product",
            { returnData: true }
          );
        } catch (err) {
          subproduct = null;
        }
      }

      const result = {
        ...field,
        apiCategory,
        product,
        subproduct,
        compatibilityMode,
        schemaType,
      };

      return result;
    } catch (error) {
      throw error;
    }
  }

  async getSchemaResponse(apiCategoryId: string, schemaTypeId: string) {
    try {
      const field = await this.repo.findFirst<any>("schema", {
        apiCategoryId,
        schemaTypeId,
        isDeleted: false,
      });

      if (!field) {
        return ResponseFactory.notFound(ResponseMessages.SCHEMA.NOT_FOUND);
      }
      const apiCategory = field.apiCategoryId
        ? await this.repo.findFirst<any>("apiEngineKeyValueStore", {
            id: field.apiCategoryId,
            isDeleted: false,
          })
        : null;
      const compatibilityMode = field.compatibilityModeId
        ? await this.repo.findFirst<any>("apiEngineKeyValueStore", {
            id: field.compatibilityModeId,
            isDeleted: false,
          })
        : null;

      const product = field.gProductId
        ? await this.grpcValidator.verify(
            "masters",
            "GetGeneralKeyValueStore",
            { id: field.gProductId },
            "general product",
            { returnData: true }
          )
        : null;

      const result = {
        ...field,
        apiCategory,
        product,
        compatibilityMode,
      };

      return result;
    } catch (error) {
      throw error;
    }
  }
  async updateSchema(id: string, dto: Partial<UpdateSchemaDto>): Promise<any> {
    const existing = await this.repo.findFirst<any>("schema", {
      id,
      isDeleted: false,
    });
    if (!existing) {
      return ResponseFactory.notFound(ResponseMessages.SCHEMA.NOT_FOUND);
    }
    if (dto.apiCategoryId) {
      const apiCategoryExists = await this.repo.findFirst<any>(
        "apiEngineKeyValueStore",
        { id: dto.apiCategoryId, isDeleted: false }
      );

      if (!apiCategoryExists) {
        return ResponseFactory.notFound(ResponseMessages.CATEGORY.NOT_FOUND);
      }
    }
    if (dto.compatibilityModeId) {
      const compatibilityMode = await this.repo.findFirst<any>(
        "apiEngineKeyValueStore",
        { id: dto.compatibilityModeId, isDeleted: false }
      );

      if (!compatibilityMode) {
        return ResponseFactory.notFound(ResponseMessages.CATEGORY.NOT_FOUND);
      }
      if (dto.gProductId) {
        const product = await this.grpcValidator.verify(
          "masters",
          "GetGeneralKeyValueStore",
          { id: dto.gProductId },
          "general product",
          { returnData: true }
        );

        if (!product) {
          return ResponseFactory.notFound("Invalid gProductId.");
        }
      }

      if (dto.gSubProductId) {
        const subProduct = await this.grpcValidator.verify(
          "masters",
          "GetGeneralKeyValueStore",
          { id: dto.gSubProductId },
          "general sub product",
          { returnData: true }
        );

        if (!subProduct) {
          return ResponseFactory.notFound("Invalid gSubProductId.");
        }
      }
    }
    const updated = await this.repo.update<any, Partial<UpdateSchemaDto>>(
      "schema",
      { id },
      {
        name: dto.name ?? existing.name,
        apiCategoryId: dto.apiCategoryId ?? existing.apiCategoryId,
        schemaTypeId: dto.schemaTypeId ?? existing.schemaType,
        version: dto.version ?? existing.version,
        gProductId: dto.gProductId ?? existing.gProductId,
        gSubProductId: dto.gSubProductId ?? existing.gSubProductId,
        jsonSchema: dto.jsonSchema ?? existing.jsonSchema,
        compatibilityModeId:
          dto.compatibilityModeId ?? existing.compatibilityMode,
        effectiveFrom: dto.effectiveFrom
          ? new Date(dto.effectiveFrom)
          : existing.effectiveFrom,
        effectiveTo: dto.effectiveTo
          ? new Date(dto.effectiveTo)
          : existing.effectiveTo,
        isActive: dto.isActive ?? existing.isActive,
      }
    );

    return updated;
  }

  async deleteSchema(ids: string[] | string) {
    const idArray = Array.isArray(ids)
      ? ids.filter(Boolean)
      : ids
          .split(",")
          .map((id) => id.trim())
          .filter(Boolean);

    const existing = await this.repo.findAll<any>("schema", {
      where: { id: { in: idArray }, isDeleted: false },
    });

    const foundIds = existing.map((field) => field.id);
    const notFoundIds = idArray.filter((id) => !foundIds.includes(id));

    if (notFoundIds.length > 0) {
      return ResponseFactory.notFound(
        `Schema with IDs ${notFoundIds.join(", ")} not found or already deleted.`
      );
    }

    await Promise.all(
      foundIds.map((id) =>
        this.repo.update(
          "schema",
          { id },
          { isDeleted: true, updatedAt: new Date() }
        )
      )
    );
  }

  async listSchema(pagination: {
    page?: number;
    limit?: number;
    filters?: Record<string, any>;
    sortBy?: string;
    sortOrder?: "asc" | "desc";
    searchTerm?: string;
    dropdown?: boolean;
  }) {
    const {
      page = 1,
      limit = 10,
      filters = {},
      sortBy = "createdAt",
      sortOrder = "desc",
      searchTerm,
      dropdown = false,
    } = pagination;

    const { where, orderBy, take, skip, select } = buildQueryOptions({
      entityName: "schema",
      filters,
      searchTerm,
      sortBy,
      sortOrder,
      page,
      limit,
      dropdown,
      deletedField: "isDeleted",
    });

    where.isDeleted = false;

    const query: any = { where, orderBy };

    if (dropdown) {
      query.select = {
        id: true,
        name: true,
        apiCategoryId: true,
        apiCategory: {
          select: { id: true, keyName: true },
        },
      };
    } else if (select && Object.keys(select).length > 0) {
      query.select = select;
    } else {
      query.include = {
        apiCategory: true,
        compatibilityMode: true,
        schemaType: true,
      };
    }

    if (!dropdown) {
      if (take) query.take = take;
      if (skip) query.skip = skip;
    }

    const [items, total] = await Promise.all([
      this.repo.findAll<any>("schema", query),
      this.repo.count<any>("schema", where),
    ]);

    const itemsWithProduct = await Promise.all(
      items.map(async (item) => {
        let product = null;
        let subproduct = null;

        if (item.gProductId) {
          product =
            (await this.grpcValidator.verify(
              "masters",
              "GetGeneralKeyValueStore",
              { id: item.gProductId },
              "general product",
              { returnData: true }
            )) || null;
        }

        if (item.gSubProductId) {
          subproduct =
            (await this.grpcValidator.verify(
              "masters",
              "GetGeneralKeyValueStore",
              { id: item.gSubProductId },
              "general sub product",
              { returnData: true }
            )) || null;
        }
        return {
          ...item,
          product,
          subproduct,
        };
      })
    );

    if (dropdown) {
      return {
        items: items.map((i) => ({
          id: i.id,
          name: i.name,
          apiCategoryId: i.apiCategoryId,
          apiCategory: i.apiCategory
            ? { id: i.apiCategory.id, keyName: i.apiCategory.keyName }
            : null,
        })),
        total,
        page,
        totalPages: Math.ceil(total / limit),
        limit,
      };
    }
    return {
      items: itemsWithProduct,
      total,
      page,
      totalPages: Math.ceil(total / limit),
      limit,
    };
  }
}
