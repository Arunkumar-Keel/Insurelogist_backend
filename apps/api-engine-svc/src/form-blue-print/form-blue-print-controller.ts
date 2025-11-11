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
        console.log('Server - Service returned:', JSON.stringify(create, null, 2));

    return {form_blueprint : create}
  }

  @GrpcMethod('ApiEngineService', 'GetFormBlueprint')
  async getFormBlueprint(data: { id: string }) {
    const getById = await this.formBlueprintService.getFormBlueprint(data.id);
    return {form_blueprint : getById}
  }

  @GrpcMethod('ApiEngineService', 'UpdateFormBlueprint')
  async updateFormBlueprint(data: { id: string } & UpdateFormBlueprintDto) {
    const update = await this.formBlueprintService.updateFormBlueprint(data);
    return {form_blueprint : update}
  }

  @GrpcMethod('ApiEngineService', 'ListFormBlueprints')
  async listFormBlueprints(data: { page: number; limit: number; filters?: Record<string, string> }) {
    const page = data.page || 1;
    const limit = data.limit || 10;
    const filterMap = data.filters || {};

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

    return {
      form_blueprints: result.items,
      total_count: result.totalItems,
      page: result.currentPage,
      page_size: result.totalPages,
    };
  }

  @GrpcMethod('ApiEngineService', 'DeleteFormBlueprint')
  async deleteFormBlueprint(data: { ids: string[]; deleted_by?: string }) {
    const result = await this.formBlueprintService.deleteFormBlueprints(data.ids, data.deleted_by);
    return {
      success: result.deletedIds.length > 0,
      deleted_count: result.deletedIds.length,
      failed_ids: [],
    };
  }
}