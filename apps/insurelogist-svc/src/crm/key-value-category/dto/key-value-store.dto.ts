import { PartialType } from "@nestjs/swagger";

export class CreateKeyValueCategoryDto {
 
  categoryName: string;
  code:string;
  description?: string;
  parentCategoryId:string;
  isActive: boolean;
  isDeleted:boolean;
  updatedBy?:string;
}
export class UpdateKeyValueCategoryDto extends PartialType(CreateKeyValueCategoryDto) {}

export class ListKeyValueCategoryDto {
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