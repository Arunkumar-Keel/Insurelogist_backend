import { PartialType } from "@nestjs/swagger";

export class CreateGeneralKeyValueCategoryDto {
 
  categoryName: string;
  code:string;
  description?: string;
  parentCategoryId:string;
  isActive: boolean;
}
export class UpdateGeneralKeyValueCategoryDto extends PartialType(CreateGeneralKeyValueCategoryDto) {}

export class ListGeneralKeyValueCategoryDto {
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