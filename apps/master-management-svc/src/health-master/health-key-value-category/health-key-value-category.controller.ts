import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { CreateKeyValueCategoryDto, ListCategoryValueDto, UpdateKeyValueCategoryDto } from './dto/health-key-value-categ.dto';
import { HealthKeyValueCategoryService } from './health-key-value-category.service';

@Controller('health-key-value-category')
export class HealthKeyValueCategoryController {
  constructor(private readonly healthKeyValueCategoryService: HealthKeyValueCategoryService) { }

  @GrpcMethod('MasterManagementService', 'CreateHealthKeyValueCategory')
  async createCategory(data: CreateKeyValueCategoryDto & { meta?: any }) {
    return this.healthKeyValueCategoryService.createCategory(data);
  }


  @GrpcMethod('MasterManagementService', 'GetHealthCategoryKeyValue')
  async getCategoryKeyValue(payload: { id: string;meta?: any}) {
    const { id, meta } = payload;
    const category = await this.healthKeyValueCategoryService.getCategoryKeyValue(id,meta);
    return category;
  }


  @GrpcMethod('MasterManagementService', 'ListHealthCategoryValue')
  async listCategoryValue(payload: ListCategoryValueDto): Promise<{
    items: any[];
    total: number;
    page: number;
    limit: number;
  }> {
    const { page, limit, isActive, isDeleted, createdBy, updatedBy, sortBy, sortOrder, searchTerm, dropdown, parentCategoryId } = payload;

    const filters = { isActive, isDeleted, createdBy, updatedBy, parentCategoryId };

    const result = await this.healthKeyValueCategoryService.listCategoryValue({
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


  @GrpcMethod('MasterManagementService', 'UpdateHealthCategoryKeyValue')
  async updateCategoryKeyValue(data: { id: string ,meta?: any} & UpdateKeyValueCategoryDto) {
    const { id,meta, ...dto } = data;
    return this.healthKeyValueCategoryService.updateCategoryKeyValue(id, dto,meta);
  }
  @GrpcMethod('MasterManagementService', 'DeleteHealthCategoryKeyValue')
  async deleteCategorykeyValue(data: { ids: string[],meta?: any }) {
    await this.healthKeyValueCategoryService.deleteCategorykeyValue(data.ids,data.meta); return {};
  }



}
