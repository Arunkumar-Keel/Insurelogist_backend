import { Controller } from '@nestjs/common';
import { MotorKeyValueCategoryService } from './motor-key-value-category.service';
import { GrpcMethod } from '@nestjs/microservices';
import { CreateKeyValueCategoryDto, ListCategoryValueDto, UpdateKeyValueCategoryDto } from './dto/motor-key-value-category.dto';

@Controller('motor-key-value-category')
export class MotorKeyValueCategoryController {
  constructor(private readonly motorKeyValueCategoryService: MotorKeyValueCategoryService) { }

  @GrpcMethod('MasterManagementService', 'CreateKeyValueCategory')
  async createCategory(data: CreateKeyValueCategoryDto) {
    return this.motorKeyValueCategoryService.createCategory(data);
  }


  @GrpcMethod('MasterManagementService', 'GetCategoryKeyValue')
  async getCategoryKeyValue({ id }: { id: string }) {
    const category = await this.motorKeyValueCategoryService.getCategoryKeyValue(id);
    return category;
  }


  @GrpcMethod('MasterManagementService', 'ListCategoryValue')
  async listCategoryValue(payload: ListCategoryValueDto): Promise<{
    items: any[];
    total: number;
    page: number;
    limit: number;
  }> {
    const { page, limit, isActive, isDeleted, createdBy, updatedBy, sortBy, sortOrder, searchTerm, dropdown, parentCategoryId } = payload;

    const filters = { isActive, isDeleted, createdBy, updatedBy, parentCategoryId };

    const result = await this.motorKeyValueCategoryService.listCategoryValue({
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
      page: result.currentPage,
      limit: result.limit,
    };
  }


  @GrpcMethod('MasterManagementService', 'UpdateCategoryKeyValue')
  async updateCategoryKeyValue(data: { id: string } & UpdateKeyValueCategoryDto) {
    const { id, ...dto } = data;
    return this.motorKeyValueCategoryService.updateCategoryKeyValue(id, dto);
  }
  @GrpcMethod('MasterManagementService', 'DeleteCategoryKeyValue')
  async deleteCategorykeyValue(data: { ids: string[] }) {
    await this.motorKeyValueCategoryService.deleteCategorykeyValue(data.ids); return {};
  }



}
