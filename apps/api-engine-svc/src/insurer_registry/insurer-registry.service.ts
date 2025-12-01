import { Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma-service/prisma.service";
import { DynamicGrpcValidationService } from "../../../../libs/grpc/dynamic-grpc-validation.service";
import { ResponseFactory } from "@app/shared";

function toGrpcTimestamp(date: Date | null | undefined) {
  if (!date) return null;
  const seconds = Math.floor(date.getTime() / 1000);
  return { seconds, nanos: 0 };
}

@Injectable()
export class InsurerRegistryService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly grpcValidator: DynamicGrpcValidationService
  ) {}

  /** CREATE */
  async createInsurerRegistry(dto: any) {
    try {
      console.log(
        "Service - Create DTO received:",
        JSON.stringify(dto, null, 2)
      );

      if (!dto.gInsurerId) {
        throw ResponseFactory.badRequest(
          "Missing required field 'gInsurerId'."
        );
      }

      // Validate insurer master
      await this.grpcValidator.verify(
        "masters",
        "GetInsurer",
        { id: dto.gInsurerId },
        "insurer master",
        { returnData: true }
      );

      const existingRegistry = await this.prisma.insurerRegistry.findFirst({
        where: {
          gInsurerId: dto.gInsurerId,
          isDeleted: false,
        },
      });

      let registry: any;
      let product: any;
      let productEnv: any;

      if (existingRegistry) {
        console.log("Service - Registry already exists, checking product...");

        // Check if product combination already exists
        const existingProduct =
          await this.prisma.insurerProductRegistry.findFirst({
            where: {
              iRegistryId: existingRegistry.id,
              gLobId: dto.gLobId || "",
              gProductId: dto.gProductId || "",
              gSubProductId: dto.gSubProductId || "",
              gVehicleCategoryId: dto.gVehicleCategoryId || "",
              isDeleted: false,
            },
          });

        if (existingProduct) {
          // Check if environment config already exists
          const existingEnv =
            await this.prisma.insurerProductRegistryEnv.findFirst({
              where: {
                insurerProductRegistryId: existingProduct.id,
                environment: dto.environment || "dev",
                isDeleted: false,
              },
            });

          if (existingEnv) {
            throw ResponseFactory.conflict(
              "Product configuration with this environment already exists for this insurer."
            );
          }

          // Create new environment for existing product
          registry = existingRegistry;
          product = existingProduct;

          productEnv = await this.prisma.insurerProductRegistryEnv.create({
            data: {
              insurerProductRegistryId: product.id,
              environmentId: dto.environment || "dev",
              integrationStatusId: dto.integrationStatus || "pending",
              onboardedAt: dto.onboardedAt ? new Date(dto.onboardedAt) : null,
              notes: dto.notes || "",
              isActive: dto.isActive ?? true,
              createdBy: dto.createdBy || "system",
            },
          });
        } else {
          // Create new product for existing registry
          registry = existingRegistry;

          product = await this.prisma.insurerProductRegistry.create({
            data: {
              iRegistryId: registry.id,
              gLobId: dto.gLobId || "",
              gProductId: dto.gProductId || "",
              gSubProductId: dto.gSubProductId || "",
              gVehicleCategoryId: dto.gVehicleCategoryId || "",
              isActive: dto.isActive ?? true,
              createdBy: dto.createdBy || "system",
            },
          });

          productEnv = await this.prisma.insurerProductRegistryEnv.create({
            data: {
              insurerProductRegistryId: product.id,
              environmentId: dto.environment || "dev",
              integrationStatusId: dto.integrationStatus || "pending",
              onboardedAt: dto.onboardedAt ? new Date(dto.onboardedAt) : null,
              notes: dto.notes || "",
              isActive: dto.isActive ?? true,
              createdBy: dto.createdBy || "system",
            },
          });
        }
      } else {
        // Create new registry, product, and environment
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

        console.log("Service - Registry created:", registry.id);

        product = await this.prisma.insurerProductRegistry.create({
          data: {
            iRegistryId: registry.id,
            gLobId: dto.gLobId || "",
            gProductId: dto.gProductId || "",
            gSubProductId: dto.gSubProductId || "",
            gVehicleCategoryId: dto.gVehicleCategoryId || "",
            isActive: dto.isActive ?? true,
            createdBy: dto.createdBy || "system",
          },
        });

        productEnv = await this.prisma.insurerProductRegistryEnv.create({
          data: {
            insurerProductRegistryId: product.id,
            environmentId: dto.environment || "dev",
            integrationStatusId: dto.integrationStatus || "pending",
            onboardedAt: dto.onboardedAt ? new Date(dto.onboardedAt) : null,
            notes: dto.notes || "",
            isActive: dto.isActive ?? true,
            createdBy: dto.createdBy || "system",
          },
        });
      }

      const response = this.mapToResponse(registry, product, productEnv);
      console.log(
        "Service - Mapped response:",
        JSON.stringify(response, null, 2)
      );

      return { insurer_registry: response };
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
      console.log("Service - Get by ID:", id);

      if (!id || !id.trim()) {
        throw ResponseFactory.badRequest("Invalid ID provided");
      }

      const registry = await this.prisma.insurerRegistry.findFirst({
        where: {
          id: id.trim(),
          isDeleted: false,
        },
      });

      console.log("Service - Registry found:", registry);

      if (!registry) {
        throw ResponseFactory.notFound(
          `InsurerRegistry with ID ${id} not found.`
        );
      }

      // FIX: Query products by iRegistryId matching the registry.id
      const product = await this.prisma.insurerProductRegistry.findFirst({
        where: {
          iRegistryId: registry.id, // This should match the registry ID
          isDeleted: false,
        },
        orderBy: {
          createdAt: "desc",
        },
      });

      console.log("Service - Product found:", product);

      const productEnv = product
        ? await this.prisma.insurerProductRegistryEnv.findFirst({
            where: {
              insurerProductRegistryId: product.id,
              isDeleted: false,
            },
            orderBy: {
              createdAt: "desc",
            },
          })
        : null;

      console.log("Service - ProductEnv found:", productEnv);

      const response = this.mapToResponse(registry, product, productEnv);
      console.log(
        "Service - Final mapped response:",
        JSON.stringify(response, null, 2)
      );

      return { insurer_registry: response };
    } catch (error) {
      console.error("Service - Get Error:", error);
      throw ResponseFactory.internalError(
        error.message || "Get operation failed."
      );
    }
  }

  async updateInsurerRegistry(dto: any) {
    try {
      console.log(
        "Service - Update DTO received:",
        JSON.stringify(dto, null, 2)
      );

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
        updatedBy: dto.updated_by || "system",
        updatedAt: new Date(),
      };

      if (dto.gInsurerId !== undefined) {
        updateData.gInsurerId = dto.gInsurerId;
      }

      if (dto.isActive !== undefined) {
        updateData.isActive = dto.isActive;
      }

      if (dto.lastCheckedAt) {
        updateData.lastCheckedAt = new Date(dto.lastCheckedAt.seconds * 1000);
      }

      const updatedRegistry = await this.prisma.insurerRegistry.update({
        where: { id: dto.id },
        data: updateData,
      });

      console.log("Service - Updated registry:", updatedRegistry.id);

      const updatedProduct = await this.prisma.insurerProductRegistry.findFirst(
        {
          where: {
            iRegistryId: updatedRegistry.id, // Fixed: use updatedRegistry.id
            isDeleted: false,
          },
          orderBy: {
            createdAt: "desc",
          },
        }
      );

      const productEnv = updatedProduct
        ? await this.prisma.insurerProductRegistryEnv.findFirst({
            where: {
              insurerProductRegistryId: updatedProduct.id,
              isDeleted: false,
            },
            orderBy: {
              createdAt: "desc",
            },
          })
        : null;

      const response = this.mapToResponse(
        updatedRegistry,
        updatedProduct,
        productEnv
      );
      console.log(
        "Service - Mapped update response:",
        JSON.stringify(response, null, 2)
      );

      return { insurer_registry: response };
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
    [key: string]: any;
  }) {
    try {
      console.log(
        "Service - List filters received:",
        JSON.stringify(filters, null, 2)
      );

      const {
        page,
        limit,
        isActive,
        isDeleted = false,
        dropdown,
        ...otherFilters
      } = filters;

      const where: any = { isDeleted };

      if (isActive !== undefined) {
        where.isActive = isActive;
      }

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

        console.log(
          "Service - Dropdown mode - Found registries:",
          registries.length
        );

        const items = registries.map((reg) => ({
          id: reg.id,
          gInsurerId: reg.gInsurerId,
          isActive: reg.isActive,
        }));

        return {
          insurer_registries: items,
          total_count: items.length,
          page: 1,
          page_size: items.length,
        };
      }

      const skip = (page - 1) * limit;

      const [registries, totalItems] = await Promise.all([
        this.prisma.insurerRegistry.findMany({
          skip,
          take: limit,
          where,
          orderBy: { createdAt: "desc" },
          include: {
            InsurerProductRegistry: {
              where: { isDeleted: false },
              orderBy: { createdAt: "desc" },
              take: 1,
              include: {
                insurerProductRegistryEnvs: {
                  where: { isDeleted: false },
                  orderBy: { createdAt: "desc" },
                  take: 1,
                },
              },
            },
          },
        }),
        this.prisma.insurerRegistry.count({ where }),
      ]);

      console.log("Service - Found registries:", registries.length);

      const items = registries.map((reg) => {
        const product = reg.InsurerProductRegistry?.[0] || null;
        const productEnv = product?.insurerProductRegistryEnvs?.[0] || null;
        return this.mapToResponse(reg, product, productEnv);
      });

      console.log("Service - Mapped items:", items.length);

      return {
        insurer_registries: items,
        total: totalItems,
        page,
        limit: limit,
      };
    } catch (error) {
      console.error("Service - List Error:", error);
      throw ResponseFactory.internalError(
        error.message || "List operation failed."
      );
    }
  }

  async deleteInsurerRegistries(ids: string[], deletedBy?: string) {
    try {
      console.log("Service - Delete IDs received:", ids);
      console.log("Service - Deleted by:", deletedBy);

      const failedIds: string[] = [];
      let deletedCount = 0;

      for (const id of ids) {
        try {
          const existing = await this.prisma.insurerRegistry.findUnique({
            where: { id },
          });

          if (!existing || existing.isDeleted) {
            console.log("Service - Registry not found or already deleted:", id);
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

            // Soft delete all products
            if (products.length > 0) {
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
          console.log("Service - Successfully deleted:", id);
        } catch (err) {
          console.error(`Service - Failed to delete registry ${id}:`, err);
          failedIds.push(id);
        }
      }

      const result = {
        success: deletedCount > 0,
        deleted_count: deletedCount,
        failed_ids: failedIds,
      };

      console.log("Service - Delete result:", JSON.stringify(result, null, 2));
      return result;
    } catch (error) {
      console.error("Service - Delete Error:", error);
      throw ResponseFactory.internalError(
        error.message || "Delete operation failed."
      );
    }
  }

  private mapToResponse(reg: any, product: any | null, productEnv: any | null) {
    const response = {
      id: reg.id || "",
      gInsurerId: reg.gInsurerId || "",
      gLobId: product?.gLobId || "",
      gProductId: product?.gProductId || "",
      gSubProductId: product?.gSubProductId || "",
      gVehicleCategoryId: product?.gVehicleCategoryId || "",
      environment: productEnv?.environment || "dev",
      integrationStatus: productEnv?.integrationStatus || "pending",
      onboardedAt: productEnv?.onboardedAt
        ? productEnv.onboardedAt.toISOString()
        : "",
      notes: productEnv?.notes || "",
      lastCheckedAt: reg.lastCheckedAt ? reg.lastCheckedAt.toISOString() : "",
      isActive: reg.isActive ?? true,
      isDeleted: reg.isDeleted ?? false,
      createdBy: reg.createdBy || "",
      updatedBy: reg.updatedBy || "",
      deletedBy: reg.deletedBy || "",
      createdAt: reg.createdAt ? reg.createdAt.toISOString() : "",
      updatedAt: reg.updatedAt ? reg.updatedAt.toISOString() : "",
      deletedAt: reg.deleted_at ? reg.deletedAt.toISOString() : "",
    };

    console.log("Service - Mapping response:", {
      registryId: reg.id,
      hasProduct: !!product,
      hasProductEnv: !!productEnv,
      response,
    });

    return response;
  }
}
