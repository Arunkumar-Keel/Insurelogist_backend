import { PartialType } from "@nestjs/mapped-types";

export class CreateGeneralKeyValueStoreDto {

  categoryId: string; 
  keyName: string; 
  parentKeyId?: string | null; 
  sortOrder?: number;
  isActive?: boolean; 
}

// For update, all fields are optional
export class UpdateGeneralKeyValueStoreDto extends PartialType(CreateGeneralKeyValueStoreDto) {}

export class ListGeneralKeyValueStoreDto {
  page: number = 1;
  limit: number = 10;
  keyName?: string;
  categoryId?: string;
}
export class SearchGeneralKeyValueStoreDto {
  search?: string;
  page: number = 1;
  limit: number = 10;
}

export class ListGeneralKeyValueStoreAllDto {
 page?: number ;
  limit?: number ;
  categoryId?: string;
  code?:string;
  parentKeyId?: string;
 keyName?: string;
 createdBy?: string;
  updatedBy?: string;
   isActive?: boolean;
  deleted?: boolean;
   dropdown?: boolean;
  parent?: boolean;

  sortBy?: string = 'createdAt';
   sortOrder?: 'asc' | 'desc' = 'desc';
   searchTerm?: string;
}