import { Controller } from '@nestjs/common';
import { ApiEngineKeyValueCategoryService } from './api-engine-key-value-category.service';
import { GrpcMethod } from '@nestjs/microservices';
import { CreateApiEngineKeyValueCategoryDto, ListApiEngineKeyValueCategoryDto, UpdateApiEngineKeyValueCategoryDto } from './dto/api-engine-key-value-category.dto';

@Controller('api-engine-key-value-category')
export class ApiEngineKeyValueCategoryController {
  constructor(private readonly apiEngineKeyValueCategoryService: ApiEngineKeyValueCategoryService) { }
  @GrpcMethod('ApiEngineService', 'CreateApiEngineKeyValueCategory')
  async createApiEngineKeyValueCategory(data: CreateApiEngineKeyValueCategoryDto & { meta?: any }) {
    return this.apiEngineKeyValueCategoryService.createApiEngineKeyValueCategory(data);
  }


  @GrpcMethod('ApiEngineService', 'GetApiEngineKeyValueCategory')
  async getApiEngineKeyValueCategory(payload: { id: string; meta?: any }) {
    const { id, meta } = payload;
    const category = await this.apiEngineKeyValueCategoryService.getApiEngineKeyValueCategory(id, meta);
    return category;
  }


  @GrpcMethod('ApiEngineService', 'ListApiEngineKeyValueCategory')
  async listApiEngineKeyValueCategory(payload: ListApiEngineKeyValueCategoryDto): Promise<{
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
      deleted,
      categoryName,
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
    if (deleted !== undefined) filters.deleted = deleted;
    if (categoryName) filters.categoryName = categoryName;
    if (createdBy) filters.createdBy = createdBy;
    if (updatedBy) filters.updatedBy = updatedBy;
    if (parentCategoryId !== undefined) filters.parentCategoryId = parentCategoryId;
    const result = await this.apiEngineKeyValueCategoryService.listApiEngineKeyValueCategory({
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

  @GrpcMethod('ApiEngineService', 'UpdateApiEngineKeyValueCategory')
  async updateApiEngineKeyValueCategory(data: { id: string,meta?: any } & UpdateApiEngineKeyValueCategoryDto) {
    const { id,meta, ...dto } = data;
    return this.apiEngineKeyValueCategoryService.updateApiEngineKeyValueCategory(id, dto,meta);
  }
  @GrpcMethod('ApiEngineService', 'DeleteApiEngineKeyValueCategory')
  async deleteApiEnginekeyValueCategory(data: { ids: string[],meta?:any }) {
    await this.apiEngineKeyValueCategoryService.deleteApiEnginekeyValueCategory(data.ids,data.meta); return {};

  }
}
