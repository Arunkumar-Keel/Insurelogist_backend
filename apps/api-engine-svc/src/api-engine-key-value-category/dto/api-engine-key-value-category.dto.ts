import { PaginationDto } from "@app/shared/dtos/pagination.dto";
import { PartialType } from "@nestjs/mapped-types";

export class CreateApiEngineKeyValueCategoryDto {
 
  categoryName: string;
  code:string;
  description?: string;
  parentCategoryId:string;
  isActive: boolean;
}
export class UpdateApiEngineKeyValueCategoryDto extends PartialType(CreateApiEngineKeyValueCategoryDto) {}

export class ListApiEngineKeyValueCategoryDto extends PaginationDto {
   
  parentCategoryId?: string;
  
}