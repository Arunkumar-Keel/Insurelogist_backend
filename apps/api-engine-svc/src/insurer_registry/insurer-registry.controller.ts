import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { InsurerRegistryService } from './insurer-registry.service';

@Controller()
export class InsurerRegistryController {
  constructor(private readonly insurerRegistryService: InsurerRegistryService) {}

  @GrpcMethod('ApiEngineService', 'CreateInsurerRegistry')
  async createInsurerRegistry(data: any,meta?:any) {
    // Validate products array
    if (!data.products || !Array.isArray(data.products)) {
      throw new Error('Products array is required');
    }

    // Transform gRPC data to service format
    const serviceData = {
      gInsurerId: data.gInsurerId,
      products: data.products.map((product: any) => ({
        gLobId: product.gLobId,
        gProductId: product.gProductId,
        gSubProductId: product.gSubProductId || null,
        gVehicleCategoryId: product.gVehicleCategoryId || null,
        isActive: product.isActive ?? true,
        environments: (product.environments || []).map((env: any) => ({
          environmentId: env.environmentId,
          integrationStatusId: env.integrationStatusId,
          onboardedAt: env.onboardedAt || null,
          notes: env.notes || '',
          isActive: env.isActive ?? true,
        })),
      })),
      isActive: data.isActive ?? true,
      lastCheckedAt: data.lastCheckedAt || null,
      createdBy: data.createdBy || 'system',
      meta
    };

    
    const result = await this.insurerRegistryService.createInsurerRegistry(serviceData);
    return result;
  }

  @GrpcMethod('ApiEngineService', 'GetInsurerRegistry')
  async getInsurerRegistry(data: { id: string ,meta?:any}) {
    const result = await this.insurerRegistryService.getInsurerRegistry(data.id,data.meta); 
 return { 
    insurer_registry: result.insurer_registry 
  };
  }

  @GrpcMethod('ApiEngineService', 'GetIRegistryByInsurerId')
  async getInsurerRegistryByInsurer(data: { gInsurerId: string }) {
    const result = await this.insurerRegistryService.getInsurerRegistryByInsurer(data.gInsurerId);
    return {
      insurer_registry: result.insurer_registry
    };
  }

  @GrpcMethod('ApiEngineService', 'UpdateInsurerRegistry')
  async updateInsurerRegistry(data: any,meta?:any) {
    const serviceData: any = {
      id: data.id,
      updatedBy: data.updatedBy || 'system',
      meta
    };

    if (data.gInsurerId) {
      serviceData.gInsurerId = data.gInsurerId;
    }

    if (data.isActive !== undefined) {
      serviceData.isActive = data.isActive;
    }

    if (data.lastCheckedAt) {
      serviceData.lastCheckedAt = data.lastCheckedAt;
    }

    if (data.products && Array.isArray(data.products)) {
      serviceData.products = data.products.map((product: any) => ({
        gLobId: product.gLobId,
        gProductId: product.gProductId,
        gSubProductId: product.gSubProductId || null,
        gVehicleCategoryId: product.gVehicleCategoryId || null,
        isActive: product.isActive ?? true,
        environments: (product.environments || []).map((env: any) => ({
          environmentId: env.environmentId,
          integrationStatusId: env.integrationStatusId,
          onboardedAt: env.onboardedAt || null,
          notes: env.notes || '',
          isActive: env.isActive ?? true,
        })),
      }));
    }

    const result = await this.insurerRegistryService.updateInsurerRegistry(serviceData);
    return result;
  }

  @GrpcMethod('ApiEngineService', 'ListInsurerRegistries')
  async listInsurerRegistry(data: {
    page: number;
    limit: number;
    filters?: Record<string, string>;
  }) {
    try {
      
      const page = data.page || 1;
      const limit = data.limit || 10;
      const filterMap = data.filters || {};

      // Parse filter values
      const parsedFilters = Object.fromEntries(
        Object.entries(filterMap).map(([key, value]) => {
          if (value === 'true') return [key, true];
          if (value === 'false') return [key, false];
          return [key, value];
        }),
      );

      const servicePayload = {
        page,
        limit,
        ...parsedFilters,
      };

      const result = await this.insurerRegistryService.listInsurerRegistry(servicePayload);
      
      return {
        insurerRegistries: result.insurer_registries || [],
        total_count: result.total_count || 0,
        page: result.page || page,
        page_size: result.page_size || Math.ceil((result.total_count || 0) / limit),
      };
    } catch (error) {
      console.error('gRPC Controller - List Error:', error);
      return {
        insurerRegistries: [],
        total_count: 0,
        page: data.page || 1,
        page_size: 0,
      };
    }
  }

  @GrpcMethod('ApiEngineService', 'DeleteInsurerRegistry')
  async deleteInsurerRegistry(data: { ids: string[]; meta?: any }) {    
    const result = await this.insurerRegistryService.deleteInsurerRegistries(
      data.ids,
      data.meta,
    );

    return {
      success: result.success,
      deleted_count: result.deleted_count,
      failed_ids: result.failed_ids,
    };
  }
}