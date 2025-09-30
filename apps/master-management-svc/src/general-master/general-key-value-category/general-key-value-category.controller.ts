import { Controller} from '@nestjs/common';
import { GeneralKeyValueCategoryService } from './general-key-value-category.service';
import { GrpcMethod } from '@nestjs/microservices';
import { CreateGeneralKeyValueCategoryDto,UpdateGeneralKeyValueCategoryDto } from '../../motor-master/dtos/general-key-value-category';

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
     categoryName,
     active,
     createdBy,
     updatedBy,
     deleted,
   }: {
     page: number;
     limit: number;
     categoryName?: string;
     active?: boolean;
     createdBy?: string;
     updatedBy?: string;
     deleted?: boolean;
   }) {
     return this.generalKeyValueCategoryService.listGeneralKeyValueCategory(
       page || 1,
       limit || 10,
       { categoryName, active, createdBy, updatedBy, deleted }
     );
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
