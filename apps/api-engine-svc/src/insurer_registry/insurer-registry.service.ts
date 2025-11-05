import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { RpcException } from '@nestjs/microservices';
import * as grpc from '@grpc/grpc-js';
import { PrismaService } from '../prisma-service/prisma.service';
import { DynamicGrpcValidationService } from '../../../../libs/grpc/dynamic-grpc-validation.service';
import { CreateInsurerRegistryDto, UpdateInsurerRegistryDto } from '../dtos/insurer-registry.dto';

function toGrpcTimestamp(date: Date | null) {
  return date ? { seconds: Math.floor(date.getTime() / 1000), nanos: 0 } : null;
}

@Injectable()
export class InsurerRegistryService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly grpcValidator: DynamicGrpcValidationService,
  ) {}

  /** CREATE */
  async createInsurerRegistry(dto: any) {
    try {
      console.log('Service - Create DTO received:', JSON.stringify(dto, null, 2));

      if (!dto.gInsurerId) {
        throw new RpcException("Missing required field 'gInsurerId'.");
      }

      // Validate insurer master
      await this.grpcValidator.verify(
        'masters',
        'GetInsurer',
        { id: dto.gInsurerId },
        'insurer master',
        { returnData: true },
      );

      const existingRegistry = await this.prisma.insurerRegistry.findFirst({
        where: {
          gInsurerId: dto.gInsurerId,
          isDeleted: false,
        },
      });

      let registry: any;
      let product: any;

      if (existingRegistry) {
        console.log('Service - Registry already exists, checking product...');
        
        // Check if product combination already exists
        const existingProduct = await this.prisma.insurerProductRegistry.findFirst({
          where: {
            iRegistryId: existingRegistry.id,
            gLobId: dto.gLobId || '',
            gProductId: dto.gProductId || '',
            gSubProductId: dto.gSubProductId || '',
            gVehicleCategoryId: dto.gVehicleCategoryId || '',
            environment: dto.environment || 'dev',
            isDeleted: false,
          },
        });

        if (existingProduct) {
          throw new RpcException(
            'Product configuration already exists for this insurer.'
          );
        }

        registry = existingRegistry;
        
        // Create new product for existing registry
        product = await this.prisma.insurerProductRegistry.create({
          data: {
            iRegistryId: registry.id,
            gLobId: dto.gLobId || '',
            gProductId: dto.gProductId || '',
            gSubProductId: dto.gSubProductId || '',
            gVehicleCategoryId: dto.gVehicleCategoryId || '',
            environment: dto.environment || 'dev',
            integrationStatus: dto.integrationStatus || 'pending',
            onboardedAt: dto.onboardedAt ? new Date(dto.onboardedAt) : null,
            notes: dto.notes || '',
            isActive: dto.isActive ?? true,
            createdBy: dto.createdBy || '',
          },
        });
      } else {
        // Create new registry
        registry = await this.prisma.insurerRegistry.create({
          data: {
            gInsurerId: dto.gInsurerId,
            lastCheckedAt: dto.lastCheckedAt ? new Date(dto.lastCheckedAt) : null,
            isActive: dto.isActive ?? true,
            createdBy: dto.createdBy || '',
          },
        });

        console.log('Service - Registry created:', registry.id);

        // Create linked insurer product registry
        product = await this.prisma.insurerProductRegistry.create({
          data: {
            iRegistryId: registry.id,
            gLobId: dto.gLobId || '',
            gProductId: dto.gProductId || '',
            gSubProductId: dto.gSubProductId || '',
            gVehicleCategoryId: dto.gVehicleCategoryId || '',
            environment: dto.environment || 'dev',
            integrationStatus: dto.integrationStatus || 'pending',
            onboardedAt: dto.onboardedAt ? new Date(dto.onboardedAt) : null,
            notes: dto.notes || '',
            isActive: dto.isActive ?? true,
            createdBy: dto.createdBy || '',
          },
        });
      }


      const response = this.mapToResponse(registry, product);
      console.log('Service - Mapped response:', JSON.stringify(response, null, 2));
      
      return response;
    } catch (error) {
      console.error('Service - Create Error:', error);
      throw new RpcException(error.message || 'Create operation failed.');
    }
  }

  /** GET BY ID */
  async getInsurerRegistry(id: string) {
    try {
      console.log('Service - Get by ID:', id);

      const registry = await this.prisma.insurerRegistry.findUnique({
        where: { id },
      });      
      
      if (!registry || registry.isDeleted) {
        throw new RpcException(`InsurerRegistry with ID ${id} not found.`);
      }

      // Get the first active product (you might want to modify this logic)
      const product = await this.prisma.insurerProductRegistry.findFirst({
        where: { 
          iRegistryId: id, 
          isDeleted: false 
        },
        orderBy: {
          createdAt: 'desc'
        }
      });

      const response = this.mapToResponse(registry, product);
      return response;
    } catch (error) {
      throw new RpcException(error.message || 'Get operation failed.');
    }
  }

  /** UPDATE */
  async updateInsurerRegistry(dto: any) {
    try {
      console.log('Service - Update DTO received:', JSON.stringify(dto, null, 2));

      const existing = await this.prisma.insurerRegistry.findUnique({ 
        where: { id: dto.id } 
      });
      
      if (!existing || existing.isDeleted) {
        throw new RpcException(`InsurerRegistry with ID ${dto.id} not found.`);
      }

      // Build update data object
      const updateData: any = {
        updatedBy: dto.updated_by || '',
        updatedAt: new Date(),
      };

      // Only update fields that are provided
      if (dto.g_insurer_id !== undefined) {
        updateData.gInsurerId = dto.g_insurer_id;
      }
      
      if (dto.active !== undefined) {
        updateData.isActive = dto.active;
      }

      if (dto.last_checked_at) {
        updateData.lastCheckedAt = new Date(dto.last_checked_at.seconds * 1000);
      }

      // Update parent registry
      const updatedRegistry = await this.prisma.insurerRegistry.update({
        where: { id: dto.id },
        data: updateData,
      });

      console.log('Service - Updated registry:', updatedRegistry.id);

      // Get child product registry (first active one)
      const updatedProduct = await this.prisma.insurerProductRegistry.findFirst({
        where: { 
          iRegistryId: dto.id, 
          isDeleted: false 
        },
        orderBy: {
          createdAt: 'desc'
        }
      });

      const response = this.mapToResponse(updatedRegistry, updatedProduct);
      console.log('Service - Mapped update response:', JSON.stringify(response, null, 2));

      return response;
    } catch (error) {
      console.error('Service - Update Error:', error);
      throw new RpcException(error.message || 'Update operation failed.');
    }
  }

  /** LIST */
  async listInsurerRegistry(filters: {
    page: number;
    limit: number;
    isActive?: boolean;
    isDeleted?: boolean;
  }) {
    try {
      console.log('Service - List filters received:', JSON.stringify(filters, null, 2));

      const { 
        page, 
        limit, 
        isActive,
        isDeleted = false,
      } = filters;
      
      const skip = (page - 1) * limit;

      // Build where clause
      const where: any = { isDeleted };
      
      if (isActive !== undefined) {
        where.isActive = isActive;
      }

      console.log('Service - List where clause:', JSON.stringify(where, null, 2));

      const [registries, totalItems] = await Promise.all([
        this.prisma.insurerRegistry.findMany({
          skip,
          take: limit,
          where,
          orderBy: { createdAt: 'desc' },
          include: {
            InsurerProductRegistry: {
              where: { isDeleted: false },
              orderBy: { createdAt: 'desc' },
              take: 1, 
            }
          }
        }),
        this.prisma.insurerRegistry.count({ where }),
      ]);

      console.log('Service - Found registries count:', registries.length);
      console.log('Service - Total count:', totalItems);

      const items = registries.map((reg) => {
        const product = reg.InsurerProductRegistry?.[0] || null;
        return this.mapToResponse(reg, product);
      });

      console.log('Service - Mapped items count:', items.length);
      console.log('Service - First item sample:', items[0] ? JSON.stringify(items[0], null, 2) : 'none');

      return {
        insurer_registries: items,
        total_count: totalItems,
        page,
        page_size: limit,
      };
    } catch (error) {
      console.error('Service - List Error:', error);
      throw new RpcException(error.message || 'List operation failed.');
    }
  }

  async deleteInsurerRegistries(ids: string[], deletedBy? :'user001') {
    try {
      console.log('Service - Delete IDs received:', ids);
      console.log('Service - Deleted by:', deletedBy);

      const failedIds: string[] = [];
      let deletedCount = 0;

      for (const id of ids) {
        try {
          const existing = await this.prisma.insurerRegistry.findUnique({ 
            where: { id } 
          });
          
          if (!existing || existing.isDeleted) {
            console.log('Service - Registry not found or already deleted:', id);
            failedIds.push(id);
            continue;
          }

          await this.prisma.$transaction([
            this.prisma.insurerRegistry.update({
              where: { id },
              data: { 
                isDeleted: true,
                deletedBy: deletedBy || '',
                deletedAt: new Date()
              },
            }),
            this.prisma.insurerProductRegistry.updateMany({
              where: { iRegistryId: id },
              data: { 
                isDeleted: true,
                deletedBy: deletedBy || '',
                deletedAt: new Date()
              },
            }),
          ]);
          
          deletedCount++;
          console.log('Service - Successfully deleted:', id);
        } catch (err) {
          console.error(`Service - Failed to delete registry ${id}:`, err);
          failedIds.push(id);
        }
      }

      const result = { 
        success: deletedCount > 0,
        deleted_count: deletedCount,
        failed_ids: failedIds
      };

      console.log('Service - Delete result:', JSON.stringify(result, null, 2));
      return result;
    } catch (error) {
      console.error('Service - Delete Error:', error);
      throw new RpcException(error.message || 'Delete operation failed.');
    }
  }

  private mapToResponse(reg: any, product: any | null) {
    const response = {
      id: reg.id,
      g_insurer_id: reg.gInsurerId,
      gLobId: product?.gLobId || '',
      gProductId: product?.gProductId || '',
      gSubProductId: product?.gSubProductId || '',
      gVehicleCategoryId: product?.gVehicleCategoryId || '',
      environment: product?.environment || 'dev',
      integrationStatus: product?.integrationStatus || 'pending',
      onboardedAt: product?.onboardedAt?.toISOString?.() || '',
      notes: product?.notes || '',
      last_checked_at: toGrpcTimestamp(reg.lastCheckedAt),
      active: reg.isActive,
      deleted: reg.isDeleted,
      created_by: reg.createdBy || '',
      updated_by: reg.updatedBy || '',
      deleted_by: reg.deletedBy || '',
      created_at: toGrpcTimestamp(reg.createdAt),
      updated_at: toGrpcTimestamp(reg.updatedAt),
      deleted_at: toGrpcTimestamp(reg.deletedAt),
    };

    return response;
  }
}