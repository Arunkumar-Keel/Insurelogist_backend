import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { InsurerKeyValueCategoryService } from './insurer-key-value-categ.service';
import { CreateInsurerKeyValueCategoryDto, UpdateInsurerKeyValueCategoryDto } from '../model/dtos/insurer-key-value-cat.dto';

@Controller()
export class InsurerKeyValueCategoryController {
  constructor(private readonly categoryService: InsurerKeyValueCategoryService) {}

  @GrpcMethod('MotorInsuranceService', 'CreateInsurerKeyValueCategory')
  async createCategory(data: CreateInsurerKeyValueCategoryDto & { meta?: any }) {
    return this.categoryService.createCategory(data);
  }

  @GrpcMethod('MotorInsuranceService', 'GetInsurerKeyValueCategory')
  async getCategory(payload: { id: string;meta?: any  }) {
            const { id, meta } = payload;
    return this.categoryService.getCategory(id,meta);
  }

  @GrpcMethod('MotorInsuranceService', 'UpdateInsurerKeyValueCategory')
  async updateCategory(data: { id: string,meta?: any } & UpdateInsurerKeyValueCategoryDto) {
    return this.categoryService.updateCategory(data);
  }

  @GrpcMethod('MotorInsuranceService', 'ListInsurerKeyValueCategories')
  async listCategories(data: { page: number; limit: number; filters?: Record<string, string> }) {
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
      dropdown: filterMap.dropdown ? filterMap.dropdown === 'true' : false,
      gInsurerId: filterMap.gInsurerId
    };

    const { items, totalItems } = await this.categoryService.listCategories(servicePayload);
    const totalPages = Math.ceil(totalItems / limit);

    return { items, totalItems, totalPages, currentPage: page };
  }

  @GrpcMethod('MotorInsuranceService', 'DeleteInsurerKeyValueCategory')
  async deleteCategory(data: { ids: string[],meta?: any }) {
    return this.categoryService.deleteCategory(data.ids,data.meta);
  }
}