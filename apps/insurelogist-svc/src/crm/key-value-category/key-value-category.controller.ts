import { Controller, Get, Post, Body, Patch, Param, Delete } from '@nestjs/common';
import { KeyValueCategoryService } from './key-value-category.service';
import { GrpcMethod } from '@nestjs/microservices';
import { CreateKeyValueCategoryDto, ListKeyValueCategoryDto, UpdateKeyValueCategoryDto } from './dto/key-value-store.dto';

@Controller('key-value-store')
export class KeyValueCategoryController {
  constructor(private readonly keyValueCategoryService: KeyValueCategoryService) { }

  @GrpcMethod('InsurelogistService', 'CreateKeyValueCategory')
  async createKeyValueCategory(data: CreateKeyValueCategoryDto & { meta?: any }) {
    return this.keyValueCategoryService.createKeyValueCategory(data);
  }

  @GrpcMethod('InsurelogistService', 'GetKeyValueCategory')
  async getKeyValueCategory(payload: { id: string; meta?: any }) {
    const { id, meta } = payload;
    const category = await this.keyValueCategoryService.getKeyValueCategory(id, meta);
    return category;
  }
  @GrpcMethod('InsurelogistService', 'ListKeyValueCategory')
  async listKeyValueCategory(payload: ListKeyValueCategoryDto): Promise<{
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
    if (categoryName) filters.categoryName = categoryName;
    if (createdBy) filters.createdBy = createdBy;
    if (updatedBy) filters.updatedBy = updatedBy;
    if (parentCategoryId !== undefined) filters.parentCategoryId = parentCategoryId;
    const result = await this.keyValueCategoryService.listKeyValueCategory({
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

  @GrpcMethod('InsurelogistService', 'UpdateKeyValueCategory')
  async updateKeyValueCategory(data: { id: string, meta?: any } & UpdateKeyValueCategoryDto) {
    const { id, meta, ...dto } = data;
    return this.keyValueCategoryService.updateKeyValueCategory(id, dto, meta);
  }
  @GrpcMethod('InsurelogistService', 'DeleteKeyValueCategory')
  async deletekeyValueCategory(data: { ids: string[], meta?: any }) {
    await this.keyValueCategoryService.deletekeyValueCategory(data.ids, data.meta); return {};
  }
}
