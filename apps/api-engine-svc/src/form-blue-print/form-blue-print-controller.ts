import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { FormBlueprintService } from './form-blue-print-service';
import { CreateFormBlueprintDto, UpdateFormBlueprintDto } from '../dtos/form-blue-print';

@Controller('form-blueprint')
export class FormBlueprintController {
  constructor(private readonly formBlueprintService: FormBlueprintService) {}

  @GrpcMethod('ApiEngineService', 'CreateFormBlueprint')
  async createFormBlueprint(data: CreateFormBlueprintDto) {
    const create = await this.formBlueprintService.createFormBlueprint(data);
    const response = { form_blueprint: create };    
    return response;
  }

  @GrpcMethod('ApiEngineService', 'GetFormBlueprint')
  async getFormBlueprint(data: { id: string }) {
    
  const getById = await this.formBlueprintService.getFormBlueprint(data.id);
      
 const response = { form_blueprint: getById };    
 return response;
  }

  @GrpcMethod('ApiEngineService', 'UpdateFormBlueprint')
  async updateFormBlueprint(data: { id: string } & UpdateFormBlueprintDto) {
    
    const update = await this.formBlueprintService.updateFormBlueprint(data);
    
    console.log('Service returned:', JSON.stringify(update, null, 2));
    
    const response = { form_blueprint: update };    
    return response;
  }

  @GrpcMethod('ApiEngineService', 'ListFormBlueprints')
  async listFormBlueprints(data: { 
    pagination?: { 
      page?: number; 
      limit?: number; 
      filters?: Record<string, string> 
    } 
  }) {
        const pagination = data.pagination || {};
    const page = pagination.page || 1;
    const limit = pagination.limit || 10;
    const filterMap = pagination.filters || {};

    const servicePayload = {
      page,
      limit,
      searchTerm: filterMap.searchTerm,
      sortBy: filterMap.sortBy,
      sortOrder: (filterMap.sortOrder as 'asc' | 'desc') || 'desc',
      isActive: filterMap.isActive !== undefined ? filterMap.isActive === 'true' : undefined,
      gProductId: filterMap.gProductId,
      apiCategoryId: filterMap.apiCategoryId,
      dropdown: filterMap.dropdown ? filterMap.dropdown === 'true' : false,
    };
    
    const result = await this.formBlueprintService.listFormBlueprints(servicePayload);
  
    const response = {
      items: result.items,
      total: result.totalItems,
      page: result.currentPage,
      limit: result.limit,
    };    
    return response;
  }

  @GrpcMethod('ApiEngineService', 'DeleteFormBlueprint')
  async deleteFormBlueprint(data: { ids: string[]; deletedBy?: string }) {
    console.log('=== gRPC Controller - DELETE ===');
    console.log('Request data:', JSON.stringify(data, null, 2));
    
    const result = await this.formBlueprintService.deleteFormBlueprints(
      data.ids, 
      data.deletedBy
    );

    const response = {
      success: result.deletedIds.length > 0,
      deleted_count: result.deletedIds.length,
      failed_ids: [],
    };
      
    return response;
  }
}