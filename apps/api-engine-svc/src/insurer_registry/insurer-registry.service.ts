import { Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma-service/prisma.service";
import { ResponseFactory } from "@app/shared";
import { DynamicGrpcValidationService } from "@app/shared/grpc/validation/dynamic-grpc-validation.service";

@Injectable()
export class InsurerRegistryService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly grpcValidator: DynamicGrpcValidationService
  ) {}

  private async getInsurerCompanyName(gInsurerId: string): Promise<string> {
    try {
      const insurerData = await this.grpcValidator.verify(
        "masters",
        "GetInsurer",
        { id: gInsurerId },
        "insurer master",
        { returnData: true }
      );
      return insurerData?.companyName || "";
    } catch (error) {
      console.error(
        `Failed to fetch company name for insurer ${gInsurerId}:`,
        error
      );
      return "";
    }
  }

  private async getGeneralKeyValueName(keyId: string): Promise<string> {
    if (!keyId) return "";
    try {
      const data = await this.grpcValidator.verify(
        "masters",
        "GetGeneralKeyValueStore",
        { id: keyId },
        "general key value store",
        { returnData: true }
      );
      return data?.keyName || "";
    } catch (error) {
      console.error(`Failed to fetch keyName for ID ${keyId}:`, error);
      return "";
    }
  }

  private async getVehicleCategoryName(categoryId: string): Promise<string> {
    if (!categoryId) return "";
    try {
      const data = await this.grpcValidator.verify(
        "masters",
        "GetCategoryKeyValue",
        { id: categoryId },
        "category key value",
        { returnData: true }
      );
      return data?.categoryName || "";
    } catch (error) {
      console.error(
        `Failed to fetch categoryName for ID ${categoryId}:`,
        error
      );
      return "";
    }
  }

  // Helper to fetch all names for a product
  private async enrichProductWithNames(product: any) {
    const [gLobName, gProductName, gSubProductName, gVehicleCategoryName] =
      await Promise.all([
        this.getGeneralKeyValueName(product.gLobId),
        this.getGeneralKeyValueName(product.gProductId),
        product.gSubProductId
          ? this.getGeneralKeyValueName(product.gSubProductId)
          : Promise.resolve(""),
        product.gVehicleCategoryId
          ? this.getVehicleCategoryName(product.gVehicleCategoryId)
          : Promise.resolve(""),
      ]);

    return {
      ...product,
      gLobName,
      gProductName,
      gSubProductName,
      gVehicleCategoryName,
    };
  }


  // Add these new helper methods using Prisma
private async getEnvironmentName(envId: string): Promise<string> {
  if (!envId) return "";
  try {
    const keyValue = await this.prisma.apiEngineKeyValueStore.findUnique({
      where: { id: envId },
      select: { keyName: true }
    });
    return keyValue?.keyName || "";
  } catch (error) {
    console.error(`Failed to fetch environment name for ID ${envId}:`, error);
    return "";
  }
}

private async getIntegrationStatusName(statusId: string): Promise<string> {
  if (!statusId) return "";
  try {
    const keyValue = await this.prisma.apiEngineKeyValueStore.findUnique({
      where: { id: statusId },
      select: { keyName: true }
    });
    return keyValue?.keyName || "";
  } catch (error) {
    console.error(`Failed to fetch status name for ID ${statusId}:`, error);
    return "";
  }
}


  

  /** CREATE */
  async createInsurerRegistry(dto: any) {
    try {
      if (!dto.gInsurerId) {
        throw ResponseFactory.badRequest(
          "Missing required field 'gInsurerId'."
        );
      }

      if (
        !dto.products ||
        !Array.isArray(dto.products) ||
        dto.products.length === 0
      ) {
        throw ResponseFactory.badRequest(
          "At least one product configuration is required."
        );
      }

      // Validate insurer exists
      await this.grpcValidator.verify(
        "masters",
        "GetInsurer",
        { id: dto.gInsurerId },
        "insurer master",
        { returnData: true }
      );

      // Check if registry already exists for this insurer
      let registry = await this.prisma.insurerRegistry.findFirst({
        where: {
          gInsurerId: dto.gInsurerId,
          isDeleted: false,
        },
      });

      // Create registry if doesn't exist
      if (!registry) {
        registry = await this.prisma.insurerRegistry.create({
          data: {
            gInsurerId: dto.gInsurerId,
            lastCheckedAt: dto.lastCheckedAt
              ? new Date(dto.lastCheckedAt)
              : null,
            isActive: dto.isActive ?? true,
            createdBy: dto.createdBy || "system",
          },
        });
      }

      // Process each product configuration
      const createdProducts: any[] = [];
      for (const productConfig of dto.products) {
        // Check if product already exists
        const existingProduct =
          await this.prisma.insurerProductRegistry.findFirst({
            where: {
              iRegistryId: registry.id,
              gLobId: productConfig.gLobId,
              gProductId: productConfig.gProductId,
              gSubProductId: productConfig.gSubProductId || null,
              gVehicleCategoryId: productConfig.gVehicleCategoryId || null,
              isDeleted: false,
            },
          });

        let product;
        if (existingProduct) {
          product = existingProduct;
        } else {
          // Create new product
          product = await this.prisma.insurerProductRegistry.create({
            data: {
              iRegistryId: registry.id,
              gLobId: productConfig.gLobId,
              gProductId: productConfig.gProductId,
              gSubProductId: productConfig.gSubProductId || null,
              gVehicleCategoryId: productConfig.gVehicleCategoryId || null,
              isActive: productConfig.isActive ?? true,
              createdBy: dto.createdBy || "system",
            },
          });
        }

        // Process environments array
        const environments = productConfig.environments || [
          {
            environmentId: "ENV_DEV",
            integrationStatusId: "STATUS_PENDING",
          },
        ];

        for (const envConfig of environments) {
          const environmentId = envConfig.environmentId || "ENV_DEV";
          const integrationStatusId =
            envConfig.integrationStatusId || "STATUS_PENDING";

          // Check if environment already exists for this product
          const existingEnv =
            await this.prisma.insurerProductRegistryEnv.findFirst({
              where: {
                insurerProductRegistryId: product.id,
                environmentId: environmentId,
                isDeleted: false,
              },
            });

          if (!existingEnv) {
            await this.prisma.insurerProductRegistryEnv.create({
              data: {
                insurerProductRegistryId: product.id,
                environmentId: environmentId,
                integrationStatusId: integrationStatusId,
                onboardedAt: envConfig.onboardedAt
                  ? new Date(envConfig.onboardedAt)
                  : null,
                notes: envConfig.notes || "",
                isActive: envConfig.isActive ?? true,
                createdBy: dto.createdBy || "system",
              },
            });
          }
        }

        createdProducts.push(product);
      }

      // Fetch complete registry with all products
      const completeRegistry = await this.getCompleteRegistry(registry.id);

      return { insurer_registry: completeRegistry };
    } catch (error) {
      console.error("Service - Create Error:", error);
      throw ResponseFactory.internalError(
        error.message || "Create operation failed."
      );
    }
  }

  /** GET BY ID */
  async getInsurerRegistry(id: string) {
    try {
      if (!id || !id.trim()) {
        throw ResponseFactory.badRequest("Invalid ID provided");
      }

      const registry = await this.prisma.insurerRegistry.findFirst({
        where: {
          id: id.trim(),
          isDeleted: false,
        },
      });

      if (!registry) {
        throw ResponseFactory.notFound(
          `InsurerRegistry with ID ${id} not found.`
        );
      }

      const completeRegistry = await this.getCompleteRegistry(registry.id);
      return { insurer_registry: completeRegistry };
    } catch (error) {
      console.error("Service - Get Error:", error);
      throw ResponseFactory.internalError(
        error.message || "Get operation failed."
      );
    }
  }

  /** UPDATE */
  async updateInsurerRegistry(dto: any) {
    try {
      if (!dto.id) {
        throw ResponseFactory.badRequest("ID is required for update");
      }

      const existing = await this.prisma.insurerRegistry.findUnique({
        where: { id: dto.id },
      });

      if (!existing || existing.isDeleted) {
        throw ResponseFactory.notFound(
          `InsurerRegistry with ID ${dto.id} not found.`
        );
      }

      const updateData: any = {
        updatedBy: dto.updatedBy || "system",
        updatedAt: new Date(),
      };

      if (dto.gInsurerId !== undefined) {
        updateData.gInsurerId = dto.gInsurerId;
      }

      if (dto.isActive !== undefined) {
        updateData.isActive = dto.isActive;
      }

      if (dto.lastCheckedAt) {
        const timestamp = dto.lastCheckedAt.seconds
          ? new Date(dto.lastCheckedAt.seconds * 1000)
          : new Date(dto.lastCheckedAt);
        updateData.lastCheckedAt = timestamp;
      }

      // Update registry
      const updatedRegistry = await this.prisma.insurerRegistry.update({
        where: { id: dto.id },
        data: updateData,
      });

      // Update products if provided
      if (
        dto.products &&
        Array.isArray(dto.products) &&
        dto.products.length > 0
      ) {
        for (const productConfig of dto.products) {
          // Find existing product
          const existingProduct =
            await this.prisma.insurerProductRegistry.findFirst({
              where: {
                iRegistryId: updatedRegistry.id,
                gLobId: productConfig.gLobId,
                gProductId: productConfig.gProductId,
                gSubProductId: productConfig.gSubProductId || null,
                gVehicleCategoryId: productConfig.gVehicleCategoryId || null,
                isDeleted: false,
              },
            });

          let product;
          if (existingProduct) {
            // Update existing product
            product = await this.prisma.insurerProductRegistry.update({
              where: { id: existingProduct.id },
              data: {
                isActive: productConfig.isActive ?? existingProduct.isActive,
                updatedBy: dto.updatedBy || "system",
              },
            });
          } else {
            // Create new product
            product = await this.prisma.insurerProductRegistry.create({
              data: {
                iRegistryId: updatedRegistry.id,
                gLobId: productConfig.gLobId,
                gProductId: productConfig.gProductId,
                gSubProductId: productConfig.gSubProductId || null,
                gVehicleCategoryId: productConfig.gVehicleCategoryId || null,
                isActive: productConfig.isActive ?? true,
                createdBy: dto.updatedBy || "system",
              },
            });
          }

          // Process environments array
          const environments = productConfig.environments || [];

          for (const envConfig of environments) {
            const environmentId = envConfig.environmentId || "ENV_DEV";

            const existingEnv =
              await this.prisma.insurerProductRegistryEnv.findFirst({
                where: {
                  insurerProductRegistryId: product.id,
                  environmentId: environmentId,
                  isDeleted: false,
                },
              });

            if (existingEnv) {
              await this.prisma.insurerProductRegistryEnv.update({
                where: { id: existingEnv.id },
                data: {
                  integrationStatusId:
                    envConfig.integrationStatusId ||
                    existingEnv.integrationStatusId,
                  onboardedAt: envConfig.onboardedAt
                    ? new Date(envConfig.onboardedAt)
                    : existingEnv.onboardedAt,
                  notes:
                    envConfig.notes !== undefined
                      ? envConfig.notes
                      : existingEnv.notes,
                  isActive: envConfig.isActive ?? existingEnv.isActive,
                  updatedBy: dto.updatedBy || "system",
                },
              });
            } else {
              await this.prisma.insurerProductRegistryEnv.create({
                data: {
                  insurerProductRegistryId: product.id,
                  environmentId: environmentId,
                  integrationStatusId:
                    envConfig.integrationStatusId || "STATUS_PENDING",
                  onboardedAt: envConfig.onboardedAt
                    ? new Date(envConfig.onboardedAt)
                    : null,
                  notes: envConfig.notes || "",
                  isActive: envConfig.isActive ?? true,
                  createdBy: dto.updatedBy || "system",
                },
              });
            }
          }
        }
      }

      const completeRegistry = await this.getCompleteRegistry(
        updatedRegistry.id
      );
      return { insurer_registry: completeRegistry };
    } catch (error) {
      console.error("Service - Update Error:", error);
      throw ResponseFactory.internalError(
        error.message || "Update operation failed."
      );
    }
  }

  /** LIST */
  async listInsurerRegistry(filters: {
    page: number;
    limit: number;
    isActive?: boolean;
    isDeleted?: boolean;
    dropdown?: boolean;
    gInsurerId?: string;
    gLobId?: string;
    gProductId?: string;
    [key: string]: any;
  }) {
    try {
      const {
        page,
        limit,
        isActive,
        isDeleted = false,
        dropdown,
        gInsurerId,
        gLobId,
        gProductId,
        ...otherFilters
      } = filters;

      const where: any = { isDeleted };

      if (isActive !== undefined) {
        where.isActive = isActive;
      }

      if (gInsurerId) {
        where.gInsurerId = gInsurerId;
      }

      // For dropdown format
      if (dropdown === true) {
        const registries = await this.prisma.insurerRegistry.findMany({
          where,
          orderBy: { createdAt: "desc" },
          select: {
            id: true,
            gInsurerId: true,
            isActive: true,
          },
        });

        const items = await Promise.all(
          registries.map(async (reg) => {
            const companyName = await this.getInsurerCompanyName(
              reg.gInsurerId
            );
            return {
              id: reg.id,
              gInsurerId: reg.gInsurerId,
              gInsurerName: companyName,
              isActive: reg.isActive,
            };
          })
        );

        return {
          insurer_registries: items,
          total_count: items.length,
          page: 1,
          page_size: items.length,
        };
      }

      const skip = (page - 1) * limit;

      // Build product filter
      const productWhere: any = { isDeleted: false };
      if (gLobId) productWhere.gLobId = gLobId;
      if (gProductId) productWhere.gProductId = gProductId;

      const [registries, totalItems] = await Promise.all([
        this.prisma.insurerRegistry.findMany({
          skip,
          take: limit,
          where,
          orderBy: { createdAt: "desc" },
          include: {
            InsurerProductRegistry: {
              where: productWhere,
              orderBy: { createdAt: "desc" },
              include: {
                insurerProductRegistryEnvs: {
                  where: { isDeleted: false },
                  orderBy: { createdAt: "desc" },
                },
              },
            },
          },
        }),
        this.prisma.insurerRegistry.count({ where }),
      ]);

      const items = await Promise.all(
        registries.map(async (reg) => {
          const mappedRegistry = await this.mapRegistryToResponse(reg);
          const companyName = await this.getInsurerCompanyName(reg.gInsurerId);
          return {
            ...mappedRegistry,
            gInsurerName: companyName,
          };
        })
      );
      return {
        insurer_registries: items,
        total_count: totalItems,
        page,
        page_size: Math.ceil(totalItems / limit),
      };
    } catch (error) {
      console.error("Service - List Error:", error);
      throw ResponseFactory.internalError(
        error.message || "List operation failed."
      );
    }
  }

  /** DELETE */
  async deleteInsurerRegistries(ids: string[], deletedBy?: string) {
    try {
      const failedIds: string[] = [];
      let deletedCount = 0;

      for (const id of ids) {
        try {
          const existing = await this.prisma.insurerRegistry.findUnique({
            where: { id },
          });

          if (!existing || existing.isDeleted) {
            failedIds.push(id);
            continue;
          }

          await this.prisma.$transaction(async (tx) => {
            // Soft delete registry
            await tx.insurerRegistry.update({
              where: { id },
              data: {
                isDeleted: true,
                deletedBy: deletedBy || "system",
                deletedAt: new Date(),
              },
            });

            // Get all products for this registry
            const products = await tx.insurerProductRegistry.findMany({
              where: { iRegistryId: id, isDeleted: false },
            });

            if (products.length > 0) {
              // Soft delete all products
              await tx.insurerProductRegistry.updateMany({
                where: { iRegistryId: id },
                data: {
                  isDeleted: true,
                  deletedBy: deletedBy || "system",
                  deletedAt: new Date(),
                },
              });

              // Soft delete all environment configs
              await tx.insurerProductRegistryEnv.updateMany({
                where: {
                  insurerProductRegistryId: { in: products.map((p) => p.id) },
                },
                data: {
                  isDeleted: true,
                  deletedBy: deletedBy || "system",
                  deletedAt: new Date(),
                },
              });
            }
          });

          deletedCount++;
        } catch (err) {
          console.error(`Service - Failed to delete registry ${id}:`, err);
          failedIds.push(id);
        }
      }

      return {
        success: deletedCount > 0,
        deleted_count: deletedCount,
        failed_ids: failedIds,
      };
    } catch (error) {
      console.error("Service - Delete Error:", error);
      throw ResponseFactory.internalError(
        error.message || "Delete operation failed."
      );
    }
  }

  /** HELPER: Get complete registry with all products and environments */
  private async getCompleteRegistry(registryId: string) {
    const registry: any = await this.prisma.insurerRegistry.findUnique({
      where: { id: registryId },
      include: {
        InsurerProductRegistry: {
          where: { isDeleted: false },
          orderBy: { createdAt: "desc" },
          include: {
            insurerProductRegistryEnvs: {
              where: { isDeleted: false },
              orderBy: { createdAt: "desc" },
            },
          },
        },
      },
    });

    const mappedRegistry = await this.mapRegistryToResponse(registry);

    const companyName = await this.getInsurerCompanyName(registry.gInsurerId);

    return {
      ...mappedRegistry,
      gInsurerName: companyName,
    };
  }

  /** HELPER: Map registry with products to response format */
  private async mapRegistryToResponse(registry: any) {
    const products = await Promise.all(
      (registry.InsurerProductRegistry || []).map(async (product: any) => {
        // Build base product object
        const baseProduct = {
          productId: product.id,
          gLobId: product.gLobId,
          gProductId: product.gProductId,
          gSubProductId: product.gSubProductId || "",
          gVehicleCategoryId: product.gVehicleCategoryId || "",
          isActive: product.isActive,
          createdAt: product.createdAt ? product.createdAt.toISOString() : "",
          updatedAt: product.updatedAt ? product.updatedAt.toISOString() : "",
        };

        // Enrich with names
        const enrichedProduct = await this.enrichProductWithNames(baseProduct);

        // Add environments
        return {
          ...enrichedProduct,
        // In mapRegistryToResponse, replace environments map with:
environments: await Promise.all(
  (product.insurerProductRegistryEnvs || []).map(async (env: any) => {
    const [environmentName, integrationStatusName] = await Promise.all([
      this.getEnvironmentName(env.environmentId),
      this.getIntegrationStatusName(env.integrationStatusId)
    ]);

    return {
      envId: env.id,
      environmentId: env.environmentId,
      environmentName,         
      integrationStatusId: env.integrationStatusId,
      integrationStatusName,    
      onboardedAt: env.onboardedAt ? env.onboardedAt.toISOString() : "",
      notes: env.notes || "",
      isActive: env.isActive,
      createdAt: env.createdAt ? env.createdAt.toISOString() : "",
      updatedAt: env.updatedAt ? env.updatedAt.toISOString() : "",
    };
  })
),

        };
      })
    );

    return {
      id: registry.id,
      gInsurerId: registry.gInsurerId,
      lastCheckedAt: registry.lastCheckedAt
        ? registry.lastCheckedAt.toISOString()
        : "",
      isActive: registry.isActive,
      isDeleted: registry.isDeleted,
      products: products,
      createdBy: registry.createdBy || "",
      updatedBy: registry.updatedBy || "",
      deletedBy: registry.deletedBy || "",
      createdAt: registry.createdAt ? registry.createdAt.toISOString() : "",
      updatedAt: registry.updatedAt ? registry.updatedAt.toISOString() : "",
      deletedAt: registry.deletedAt ? registry.deletedAt.toISOString() : "",
    };
  }
}