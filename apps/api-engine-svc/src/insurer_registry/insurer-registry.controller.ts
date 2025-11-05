import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { InsurerRegistryService } from './insurer-registry.service';
import { CreateInsurerRegistryDto, UpdateInsurerRegistryDto } from '../dtos/insurer-registry.dto';

@Controller()
export class InsurerRegistryController {
  constructor(private readonly insurerRegistryService: InsurerRegistryService) {}

 @GrpcMethod('ApiEngineService', 'CreateInsurerRegistry')
  async createInsurerRegistry(data: any) {
    console.log('datadata', data);
    
    const registry = await this.insurerRegistryService.createInsurerRegistry(data);
    return { insurer_registry: registry }; 
  }

 @GrpcMethod('ApiEngineService', 'GetInsurerRegistry')
  async getInsurerRegistry(data: { id: string }) {
    const registry = await this.insurerRegistryService.getInsurerRegistry(data.id);
    return { insurer_registry: registry }; 
  }

 @GrpcMethod('ApiEngineService', 'UpdateInsurerRegistry')
  async updateInsurerRegistry(data: { id: string } & UpdateInsurerRegistryDto) {
    const updated = await this.insurerRegistryService.updateInsurerRegistry(data);
    return { insurer_registry: updated }; 
  }

 @GrpcMethod('ApiEngineService', 'ListInsurerRegistries')
  async listInsurerRegistry(data: {
    page: number;
    limit: number;
    filters?: Record<string, string>;
  }) {
    const page = data.page || 1;
    const page_size = data.limit || 10;
    const filterMap = data.filters || {};

    const servicePayload = {
      page,
      limit: page_size,
      searchTerm: filterMap.searchTerm,
      sortBy: filterMap.sortBy,
      sortOrder: (filterMap.sortOrder as 'asc' | 'desc') || 'desc',
      isActive: filterMap.isActive ? filterMap.isActive === 'true' : undefined,
      isDeleted: filterMap.isDeleted ? filterMap.isDeleted === 'true' : false,
      gInsurerId: filterMap.gInsurerId,
      createdBy: filterMap.createdBy,
      updatedBy: filterMap.updatedBy,
    };

    const result = await this.insurerRegistryService.listInsurerRegistry(servicePayload);
   console.log('resultresult',result);
   
  return {
    insurer_registries: result.insurer_registries, 
    total_count: result.total_count,
    page: result.page,      
    page_size: result.page_size,
  };
  }

 @GrpcMethod('ApiEngineService', 'DeleteInsurerRegistry')
  async deleteInsurerRegistry(data: { ids: string[] }) {
    await this.insurerRegistryService.deleteInsurerRegistries(data.ids);
    return {
      success: true,
      deleted_count: 1,
      failed_ids: [],
    }; 
  }
}
