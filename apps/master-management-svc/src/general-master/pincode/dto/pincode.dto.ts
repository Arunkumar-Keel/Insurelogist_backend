import { PartialType } from "@nestjs/mapped-types";

export class CreateGeneralPincodeDto {
  cityId: string;
  districtId: string;
  stateId: string;
  countryId: string;
  pincode: string;
  taluk?: string;
  isActive?: boolean;
}

export class UpdateGeneralPincodeDto extends PartialType(CreateGeneralPincodeDto) {}

export class SearchGeneralPincodeDto {
  search?: string;
  page?: number = 1;
  limit?: number = 10;
}

export class ListGeneralPincodeDto {
  page: number;
  limit: number;
  countryId?: string;
  stateId?: string;
  districtId?: string;
  cityId?: string;
  taluk?: string;
  code?: string;
  isActive?: boolean;
  createdBy?: string;
  updatedBy?: string;
  isDeleted?: boolean;
  sortBy?: string = 'createdAt';
  sortOrder?: 'asc' | 'desc' = 'desc';
  searchTerm?: string;
  dropdown?: boolean = false;
}
