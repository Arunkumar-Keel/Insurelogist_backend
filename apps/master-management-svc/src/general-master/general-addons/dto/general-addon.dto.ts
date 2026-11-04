import { PartialType } from "@nestjs/mapped-types";

export class CreateAddonsDto {
  name: string;
  description?: string;
  autoApply: boolean;
  mandatory: boolean;
  isActive?: boolean;
  productIds: string[]; // array
  policyTypeIds: string[]; // array
  motorCategoryId: string;
  isPreviousPolicy?: boolean;
  sortOrder?: number;
}
export class UpdateAddonsDto extends PartialType(CreateAddonsDto) {}

export class ListAddonsDto {
  page?: number;
  limit?: number;
  isActive?: boolean;
  productId?: string;
  policyTypeId?: string;
  categoryId?: string;
  createdBy?: string;
  updatedBy?: string;
  deleted?: boolean;
  name?: string;
  description?: string;
  autoApply?: boolean;
  mandatory?: boolean;
  searchTerm?: string;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
  dropdown?: boolean;
  motorCategoryId?: string;
  isGeneral?: boolean;
}

export class SearchAddonsDto {
  search?: string;
  page?: number = 1;
  limit?: number = 10;
}
