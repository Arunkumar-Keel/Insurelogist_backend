import { PaginationDto } from "@app/shared/dtos/pagination.dto";
import { PartialType } from "@nestjs/mapped-types";

export class CreateOrchestrationKeyValueCategoryDto {
 
  categoryName: string;
  code:string;
  description?: string;
  parentCategoryId:string;
  isActive: boolean;
}
export class UpdateOrchestrationKeyValueCategoryDto extends PartialType(CreateOrchestrationKeyValueCategoryDto) {}

export class ListOrchestrationKeyValueCategoryDto extends PaginationDto {
   
  parentCategoryId?: string;
  
}