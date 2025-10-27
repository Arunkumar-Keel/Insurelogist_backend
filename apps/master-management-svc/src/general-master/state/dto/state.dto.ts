import { PartialType } from "@nestjs/mapped-types";

export class CreateGeneralStateDto {
  countryId: string;
  name: string;
  code: string;
  displayName: string;
  isActive?: boolean;
}

export class UpdateGeneralStateDto extends PartialType(CreateGeneralStateDto) {}
export class ListGeneralStateDto {
  page: number;
  limit: number;
  countryId?: string;
  name?: string;
  code?: string;
  displayName?: string;
  isActive?: boolean;
  createdBy?: string;
  updatedBy?: string;
  deleted?: boolean;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  searchTerm?: string;
  dropdown?: boolean;
}
export class SearchGeneralStateDto {
  search?: string;
  page?: number = 1;
  limit?: number = 10;
}
