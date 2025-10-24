import { Controller} from '@nestjs/common';
import { GeneralKeyValueCategoryService } from './general-key-value-category.service';
import { GrpcMethod } from '@nestjs/microservices';
import { CreateGeneralKeyValueCategoryDto,ListGeneralKeyValueCategoryDto,UpdateGeneralKeyValueCategoryDto } from './dto/general-key-value-category.dto';

@Controller('general-key-value-category')
export class GeneralKeyValueCategoryController {
  constructor(private readonly generalKeyValueCategoryService: GeneralKeyValueCategoryService) {}

  @GrpcMethod('MasterManagementService', 'CreateGeneralKeyValueCategory')
   async createGeneralKeyValueCategory(data: CreateGeneralKeyValueCategoryDto) {
     return this.generalKeyValueCategoryService.createGeneralKeyValueCategory(data);
   }
 
   
 
   @GrpcMethod('MasterManagementService', 'GetGeneralKeyValueCategory')
   async getGeneralKeyValueCategory({ id }: { id: string }) {
     const category = await this.generalKeyValueCategoryService.getGeneralKeyValueCategory(id);
     return category;
   }
@GrpcMethod('MasterManagementService', 'ListGeneralKeyValueCategory')
async listGeneralKeyValueCategory(payload: ListGeneralKeyValueCategoryDto): Promise<{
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
  const result = await this.generalKeyValueCategoryService.listGeneralKeyValueCategory({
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

   @GrpcMethod('MasterManagementService', 'UpdateGeneralKeyValueCategory')
   async updateGeneralKeyValueCategory(data: { id: string } & UpdateGeneralKeyValueCategoryDto) {
     const { id, ...dto } = data;
     return this.generalKeyValueCategoryService.updateGeneralKeyValueCategory(id, dto);
   }
   @GrpcMethod('MasterManagementService', 'DeleteGeneralKeyValueCategory')
   async deleteGeneralkeyValueCategory(data: { ids: string[] }) {
     await this.generalKeyValueCategoryService.deleteGeneralkeyValueCategory(data.ids); return {};
   }
 
 
}
