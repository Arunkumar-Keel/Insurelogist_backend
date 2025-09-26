import { Controller } from '@nestjs/common';
import { MotorKeyValueCategoryService } from './motor-key-value-category.service';
import { GrpcMethod } from '@nestjs/microservices';
import { CreateKeyValueCategoryDto,UpdateKeyValueCategoryDto } from './dto/motor-key-value-category.dto';

@Controller('motor-key-value-category')
export class MotorKeyValueCategoryController {
  constructor(private readonly motorKeyValueCategoryService: MotorKeyValueCategoryService) {}

  @GrpcMethod('MasterManagementService', 'CreateKeyValueCategory')
   async createCategory(data: CreateKeyValueCategoryDto) {
     return this.motorKeyValueCategoryService.createCategory(data);
   }
 
   @GrpcMethod('MasterManagementService', 'ListCategoryKeyValue')
   async listCategoryKeyValue(_: {}) {
     return this.motorKeyValueCategoryService.listCategoryKeyValue();
   }
 
   @GrpcMethod('MasterManagementService', 'GetCategoryKeyValue')
   async getCategoryKeyValue({ id }: { id: string }) {
     const category = await this.motorKeyValueCategoryService.getCategoryKeyValue(id);
     return category;
   }
   @GrpcMethod('MasterManagementService', 'ListCategoryValue')
   async listCategoryValue({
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
     return this.motorKeyValueCategoryService.listCategoryValue(
       page || 1,
       limit || 10,
       { categoryName, active, createdBy, updatedBy, deleted }
     );
   }
 
   @GrpcMethod('MasterManagementService', 'UpdateCategoryKeyValue')
   async updateCategoryKeyValue(data: { id: string } & UpdateKeyValueCategoryDto) {
     const { id, ...dto } = data;
     return this.motorKeyValueCategoryService.updateCategoryKeyValue(id, dto);
   }
   @GrpcMethod('MasterManagementService', 'DeleteCategoryKeyValue')
   deleteCategorykeyValue(data: { id: string }) {
     this.motorKeyValueCategoryService.deleteCategorykeyValue(data.id); return {};
   }
 
 
 
}
