import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { InsurerRegistryService } from './insurer-registry.service';

@Controller()
export class InsurerRegistryController {
  constructor(private readonly insurerRegistryService: InsurerRegistryService) {}

  @GrpcMethod('ApiEngineService', 'CreateInsurerRegistry')
  async createInsurerRegistry(data: any) {
    console.log('gRPC Controller - Create received:', JSON.stringify(data, null, 2));
    
    const registry = await this.insurerRegistryService.createInsurerRegistry(data);
    
    const response = { insurer_registry: registry };
    console.log('gRPC Controller - Create response:', JSON.stringify(response, null, 2));
    
    return response;
  }

  @GrpcMethod('ApiEngineService', 'GetInsurerRegistry')
  async getInsurerRegistry(data: { id: string }) {
    console.log('gRPC Controller - Get received:', JSON.stringify(data, null, 2));
    
    const registry = await this.insurerRegistryService.getInsurerRegistry(data.id);
    
    const response = { insurer_registry: registry };
    console.log('gRPC Controller - Get response:', JSON.stringify(response, null, 2));
    
    return response;
  }

  @GrpcMethod('ApiEngineService', 'UpdateInsurerRegistry')
  async updateInsurerRegistry(data: any) {
    console.log('gRPC Controller - Update received:', JSON.stringify(data, null, 2));
    
    const updated = await this.insurerRegistryService.updateInsurerRegistry(data);
    
    const response = { insurer_registry: updated };
    console.log('gRPC Controller - Update response:', JSON.stringify(response, null, 2));
    
    return response;
  }

@GrpcMethod('ApiEngineService', 'ListInsurerRegistries')
async listInsurerRegistry(data: {
  page: number;
  limit: number;
  filters?: Record<string, string>;
}) {
  try {
    console.log('gRPC Controller - List received:', JSON.stringify(data, null, 2));

    const page = data.page || 1;
    const limit = data.limit || 10;
    const filterMap = data.filters || {};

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

    console.log('gRPC Controller - Service payload:', JSON.stringify(servicePayload, null, 2));

    const result = await this.insurerRegistryService.listInsurerRegistry(servicePayload);
    console.log('Service result:', result);

    return {
      insurer_registries: result.insurer_registries,
      total_count: result.total_count,
      page: result.page,
      page_size: result.page_size,
    };

  } catch (error) {
    console.error('Error in listInsurerRegistry:', error);

    // Handle known errors or fallback to generic
    return {
      insurer_registries: [],
      total_count: 0,
      page: data.page || 1,
      page_size: data.limit || 10,
      error: error?.message || 'Internal server error while listing insurer registries',
    };
  }
}

  @GrpcMethod('ApiEngineService', 'DeleteInsurerRegistry')
  async deleteInsurerRegistry(data: { ids: string[]; deleted_by?: string }) {
    console.log('gRPC Controller - Delete received:', JSON.stringify(data, null, 2));
    
    const result = await this.insurerRegistryService.deleteInsurerRegistries(
      data.ids,
    );
    
    const response = {
      success: result.success,
      deleted_count: result.deleted_count,
      failed_ids: result.failed_ids,
    };
    
    console.log('gRPC Controller - Delete response:', JSON.stringify(response, null, 2));
    
    return response;
  }
}