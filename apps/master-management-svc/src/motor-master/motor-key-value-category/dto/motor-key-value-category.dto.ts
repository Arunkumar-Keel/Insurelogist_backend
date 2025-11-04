import { PartialType } from "@nestjs/swagger";

export class CreateKeyValueCategoryDto {
  categoryName: string;
  code:string;
  description: string;
  parentCategoryId:string;
  isActive: boolean;
}
export class UpdateKeyValueCategoryDto extends PartialType(CreateKeyValueCategoryDto) {}

export class ListCategoryValueDto {
  page?: number;
  limit?: number;
  categoryName?: string;
  isActive?: boolean;
  isDeleted?: boolean;
  createdBy?: string;
  updatedBy?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  searchTerm?: string;
  dropdown?: boolean;
  parentCategoryId?: string; 
}