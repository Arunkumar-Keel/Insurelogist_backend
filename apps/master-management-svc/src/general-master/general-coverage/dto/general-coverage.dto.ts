import { PartialType } from "@nestjs/mapped-types";

export class CreateGeneralCoveragesDto {
  name: string;
  description?: string;

  coverageTypeId: string;
  productId: string;
  policyTypeIds: string[];

  autoApply?: boolean;
  mandatory?: boolean;
  isActive?: boolean;
  motorCategoryId: string;

  isPreviousPolicy?: boolean;
  config?: Record<string, any>;
}

export class UpdateCoveragedto extends PartialType(CreateGeneralCoveragesDto) {}

export class ListCoveragedto {
  page?: number;
  limit?: number;
  isActive?: boolean;
  productId?: string;
  createdBy?: string;
  updatedBy?: string;
  deleted?: boolean;
  name?: string;
  description?: string;
  autoApply?: boolean;
  mandatory?: boolean;
  policyTypeId?: string;
  categoryId?: string;
  coverageTypeId?: string;
  searchTerm?: string;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
  dropdown?: boolean;
  motorCategoryId?: string;

  isSelect?: boolean;
  selectOptions?: any[] | null;
  isPreviousPolicy?:boolean;
  fieldType?:string
}

export class SearchGeneralCoverageDto {
  search?: string;
  page?: number = 1;
  limit?: number = 10;
}
