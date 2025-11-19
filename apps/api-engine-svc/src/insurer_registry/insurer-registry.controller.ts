import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { InsurerRegistryService } from './insurer-registry.service';

@Controller()
export class InsurerRegistryController {
  constructor(private readonly insurerRegistryService: InsurerRegistryService) {}

  @GrpcMethod('ApiEngineService', 'CreateInsurerRegistry')
  async createInsurerRegistry(data: any) {
    console.log('gRPC Controller - Create received:', JSON.stringify(data, null, 2));
    
    const result = await this.insurerRegistryService.createInsurerRegistry(data);
    
    console.log('gRPC Controller - Create returning:', JSON.stringify(result, null, 2));
    
    return result;
  }

  @GrpcMethod('ApiEngineService', 'GetInsurerRegistry')
  async getInsurerRegistry(data: { id: string }) {
    console.log('gRPC Controller - Get received:', JSON.stringify(data, null, 2));
    
    const result = await this.insurerRegistryService.getInsurerRegistry(data.id);
    
    console.log('gRPC Controller - Get returning:', JSON.stringify(result, null, 2));
    
    return result;
  }

  @GrpcMethod('ApiEngineService', 'UpdateInsurerRegistry')
  async updateInsurerRegistry(data: any) {
    console.log('gRPC Controller - Update received:', JSON.stringify(data, null, 2));
    
    const result = await this.insurerRegistryService.updateInsurerRegistry(data);
    
    console.log('gRPC Controller - Update returning:', JSON.stringify(result, null, 2));
    
    return result;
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

      const result = await this.insurerRegistryService.listInsurerRegistry(servicePayload);
      
      console.log('gRPC Controller - List service result:', JSON.stringify(result, null, 2));
        return {
        insurer_registries: result.insurer_registries || [],
        total: result.total_count || 0,
        page: result.page || page,
        limit: result.page_size || limit,
      };
    } catch (error) {
      console.error('gRPC Controller - List Error:', error);

      return {
        insurer_registries: [],
        total: 0,
        page: data.page || 1,
        limit: data.limit || 10,
      };
    }
  }

  @GrpcMethod('ApiEngineService', 'DeleteInsurerRegistry')
  async deleteInsurerRegistry(data: { ids: string[]; deleted_by?: string }) {
    console.log('gRPC Controller - Delete received:', JSON.stringify(data, null, 2));
    
    const result = await this.insurerRegistryService.deleteInsurerRegistries(
      data.ids,
      data.deleted_by
    );
    
    const response = {
      success: result.success,
      deleted_count: result.deleted_count,
      failed_ids: result.failed_ids,
    };
    
    console.log('gRPC Controller - Delete returning:', JSON.stringify(response, null, 2));
    
    return response;
  }
}