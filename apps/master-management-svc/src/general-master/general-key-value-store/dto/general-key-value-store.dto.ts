import { PartialType } from "@nestjs/mapped-types";

export class CreateGeneralKeyValueStoreDto {

  categoryId: string; 
  keyName: string; 
  parentKeyId?: string | null; 
  sortOrder?: number;
  active?: boolean; 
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