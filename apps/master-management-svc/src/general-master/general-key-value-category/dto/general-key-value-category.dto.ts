import { PartialType } from "@nestjs/swagger";

export class CreateGeneralKeyValueCategoryDto {
 
  categoryName: string;
  iplIdFormat:string;
  description: string;
  parentId:string;
  active: boolean;
}
export class UpdateGeneralKeyValueCategoryDto extends PartialType(CreateGeneralKeyValueCategoryDto) {}

export class ListGeneralKeyValueCategoryDto {
 
  page?: number = 1;
  limit?: number = 10;
  filters?: Record<string, any> = {};
  sortBy?: string = 'createdAt';
  sortOrder?: 'asc' | 'desc' = 'desc';
  searchTerm?: string;
  dropdown?: boolean = false;
}