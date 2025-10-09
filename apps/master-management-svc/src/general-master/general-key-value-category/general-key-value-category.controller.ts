import { Controller} from '@nestjs/common';
import { GeneralKeyValueCategoryService } from './general-key-value-category.service';
import { GrpcMethod } from '@nestjs/microservices';
import { CreateGeneralKeyValueCategoryDto,UpdateGeneralKeyValueCategoryDto } from './dto/general-key-value-category.dto';

@Controller('general-key-value-category')
export class GeneralKeyValueCategoryController {
  constructor(private readonly generalKeyValueCategoryService: GeneralKeyValueCategoryService) {}

  @GrpcMethod('MasterManagementService', 'CreateGeneralKeyValueCategory')
   async createGeneralKeyValueCategory(data: CreateGeneralKeyValueCategoryDto) {
     return this.generalKeyValueCategoryService.createGeneralKeyValueCategory(data);
   }
 
   @GrpcMethod('MasterManagementService', 'ListGeneralKeyValueCategoryAll')
   async listGeneralKeyValueCategoryAll(_: {}) {
     return this.generalKeyValueCategoryService.listGeneralKeyValueCategoryAll();
   }
 
   @GrpcMethod('MasterManagementService', 'GetGeneralKeyValueCategory')
   async getGeneralKeyValueCategory({ id }: { id: string }) {
     const category = await this.generalKeyValueCategoryService.getGeneralKeyValueCategory(id);
     return category;
   }
  @GrpcMethod('MasterManagementService', 'ListGeneralKeyValueCategory')
async listGeneralKeyValueCategory({
  page,
  limit,
  active,
  createdBy,
  updatedBy,
  deleted,
}: {
  page: number;
  limit: number;
  active?: boolean;
  createdBy?: string;
  updatedBy?: string;
  deleted?: boolean;
}) {
  const result = await this.generalKeyValueCategoryService.listGeneralKeyValueCategory(
    page, 
    limit, 
    {
      active,
      createdBy,
      updatedBy,
      deleted,
    }
  );

  return {
    items: result.items || [],
total: result.totalItems || 0,     currentPage: result.currentPage || page,
    totalPages: result.totalPages || Math.ceil((result.totalItems || 0) / limit),
  };
}
   @GrpcMethod('MasterManagementService', 'UpdateGeneralKeyValueCategory')
   async updateGeneralKeyValueCategory(data: { id: string } & UpdateGeneralKeyValueCategoryDto) {
     const { id, ...dto } = data;
     return this.generalKeyValueCategoryService.updateGeneralKeyValueCategory(id, dto);
   }
   @GrpcMethod('MasterManagementService', 'DeleteGeneralKeyValueCategory')
   deleteGeneralkeyValueCategory(data: { id: string }) {
     this.generalKeyValueCategoryService.deleteGeneralkeyValueCategory(data.id); return {};
   }
 
 
}
