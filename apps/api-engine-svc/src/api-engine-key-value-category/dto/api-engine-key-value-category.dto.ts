import { PartialType } from "@nestjs/swagger";

export class CreateApiEngineKeyValueCategoryDto {
 
  categoryName: string;
  code:string;
  description?: string;
  parentCategoryId:string;
  isActive: boolean;
}
export class UpdateApiEngineKeyValueCategoryDto extends PartialType(CreateApiEngineKeyValueCategoryDto) {}

export class ListApiEngineKeyValueCategoryDto {
   page?: number;
   limit?: number;
  categoryName?: string;
   isActive?: boolean;
  deleted?: boolean;
  createdBy?: string;
   updatedBy?: string;
  parentCategoryId?: string;
  sortBy?: string;
   sortOrder?: 'asc' | 'desc';
   searchTerm?: string;
  dropdown?: boolean;
}