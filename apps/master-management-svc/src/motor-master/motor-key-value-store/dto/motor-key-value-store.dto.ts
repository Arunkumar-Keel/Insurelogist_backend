import { PartialType } from "@nestjs/swagger";

export class CreateKeyValueStoreDto {
  categoryId: string;
  keyName: string;
  parentKeyId?: string | null;
  sortOrder?: number;
  isActive?: boolean;
  isTW?: boolean;
}

export class UpdateKeyValueStoreDto extends PartialType(
  CreateKeyValueStoreDto,
) {}

export class ListKeyValueStoreDto {
  page?: number;
  limit?: number;
  categoryId?: string;
  code?: string;
  parentKeyId?: string;
  keyName?: string;
  isActive?: boolean;
  isDeleted?: boolean;
  createdBy?: string;
  updatedBy?: string;
  sortBy?: string;
  sortOrder?: "asc" | "desc" = "desc";
  searchTerm?: string;
  dropdown?: boolean;
  parent?: boolean;
  isTW?: boolean;
}
export class SearchKeyValueStoreDto {
  search?: string;
  page: number = 1;
  limit: number = 10;
}
