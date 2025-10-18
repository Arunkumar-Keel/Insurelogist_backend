import { PartialType } from "@nestjs/mapped-types";

export class CreateGeneralDistrictDto {
  stateId: string;
  name: string;
  isActive?: boolean;
  createdBy?: string;
}

export class UpdateGeneralDistrictDto extends PartialType(CreateGeneralDistrictDto) { }

export class ListGeneralDistrictDto {
  page?: number;
  limit?: number;
  countryId?: string;
  stateId?: string;
  isActive?: boolean;
  createdBy?: string;
  updatedBy?: string;
  deleted?: boolean;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  searchTerm?: string;
  dropdown?: boolean | string;
}
export class SearchGeneralDistrictDto {
 
  search?: string;
  page?: number = 1;
  limit?: number = 10;
}
