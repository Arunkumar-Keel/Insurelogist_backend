import { Controller } from '@nestjs/common';
import { OrchestrationKeyValueCategoryService } from './orchestration-key-value-category.service';
import { GrpcMethod } from '@nestjs/microservices';
import { CreateOrchestrationKeyValueCategoryDto, ListOrchestrationKeyValueCategoryDto, UpdateOrchestrationKeyValueCategoryDto } from './dto/orchestration-key-value-category.dto';

@Controller('orchestration-category')
export class OrchestrationeKeyValueCategoryController {
  constructor(private readonly orchestrationKeyValueCategoryService: OrchestrationKeyValueCategoryService) { }
  @GrpcMethod('OrchestrationService', 'CreateOrchestrationKeyValueCategory')
  async createOrchestrationKeyValueCategory(data: CreateOrchestrationKeyValueCategoryDto & { meta?: any }) {
    return this.orchestrationKeyValueCategoryService.createOrchestrationKeyValueCategory(data);
  }


  @GrpcMethod('OrchestrationService', 'GetOrchestrationKeyValueCategory')
  async getOrchestrationKeyValueCategory(payload: { id: string; meta?: any }) {
    const { id, meta } = payload;
    const category = await this.orchestrationKeyValueCategoryService.getOrchestrationKeyValueCategory(id, meta);
    return category;
  }


  @GrpcMethod('OrchestrationService', 'ListOrchestrationKeyValueCategory')
  async listOrchestrationKeyValueCategory(payload: ListOrchestrationKeyValueCategoryDto): Promise<{
    items: any[];
    total: number;
    page: number;
    limit: number;
    totalPages?: number;
  }> {
    const {
      page = 1,
      limit = 10,
      isActive,
      createdBy,
      updatedBy,
      parentCategoryId,
      sortBy = 'createdAt',
      sortOrder = 'desc',
      searchTerm,
      dropdown = false
    } = payload;

    const filters: Record<string, any> = {};
    if (isActive !== undefined) filters.isActive = isActive;
    if (createdBy) filters.createdBy = createdBy;
    if (updatedBy) filters.updatedBy = updatedBy;
    if (parentCategoryId !== undefined) filters.parentCategoryId = parentCategoryId;
    const result = await this.orchestrationKeyValueCategoryService.listOrchestrationKeyValueCategory({
      page,
      limit,
      filters,
      sortBy,
      sortOrder,
      searchTerm,
      dropdown,
    });

    return {
      items: result.items,
      total: result.total,
      page: result.page,
      limit: result.limit,
      totalPages: result.totalPages,
    };
  }

  @GrpcMethod('OrchestrationService', 'UpdateOrchestrationKeyValueCategory')
  async updateOrchestrationKeyValueCategory(data: { id: string,meta?: any } & UpdateOrchestrationKeyValueCategoryDto) {
    const { id,meta, ...dto } = data;
    return this.orchestrationKeyValueCategoryService.updateOrchestrationKeyValueCategory(id, dto,meta);
  }
  @GrpcMethod('OrchestrationService', 'deleteOrchestrationKeyValueCategory')
  async deleteOrchestrationkeyValueCategory(data: { ids: string[],meta?:any }) {
    await this.orchestrationKeyValueCategoryService.deleteOrchestrationkeyValueCategory(data.ids,data.meta); return {};

  }
}
