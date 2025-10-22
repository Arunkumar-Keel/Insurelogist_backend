import { Controller, NotFoundException } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { InsurerKeyValueCategoryService } from './insurer-key-value-categ.service';
import { CreateInsurerKeyValueCategoryDto, UpdateInsurerKeyValueCategoryDto } from '../model/dtos/insurer-key-value-cat.dto';


@Controller()
export class InsurerKeyValueCategoryController {
  constructor(private readonly categoryService: InsurerKeyValueCategoryService) {}

  @GrpcMethod('MotorInsuranceService', 'CreateInsurerKeyValueCategory')
  async createCategory(data: CreateInsurerKeyValueCategoryDto) {
    return this.categoryService.createCategory(data);
  }

  @GrpcMethod('MotorInsuranceService', 'GetInsurerKeyValueCategory')
  async getCategory(data: { id: string }) {
    return this.categoryService.getCategory(data.id);
  }

  @GrpcMethod('MotorInsuranceService', 'UpdateInsurerKeyValueCategory')
  async updateCategory(data: { id: string } & UpdateInsurerKeyValueCategoryDto) {
    return this.categoryService.updateCategory(data);
  }

  @GrpcMethod('MotorInsuranceService', 'ListInsurerKeyValueCategorys')
  async listCategories(data: { page: number; limit: number }) {
    const page = data.page || 1;
    const limit = data.limit || 10;

    const { items, totalItems } = await this.categoryService.listCategories(page, limit);
    const totalPages = Math.ceil(totalItems / limit);

    return { items, totalItems, totalPages, currentPage: page };
  }

  @GrpcMethod('MotorInsuranceService', 'DeleteInsurerKeyValueCategory')
  async deleteCategory(data: { id: string }) {
    await this.categoryService.deleteCategory(data.id);
    return {};
  }
}
