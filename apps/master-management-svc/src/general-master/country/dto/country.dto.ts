import { PartialType } from "@nestjs/mapped-types";

export class CreateGeneralCountryDto {
 
  name: string; 
  logo? : string;          
  code?: string;         
  isActive?: boolean;
}

export class UpdateGeneralCountryDto extends PartialType(CreateGeneralCountryDto) {}

export class SearchGeneralCountryDto {
 
  search?: string;
  page?: number = 1;
  limit?: number = 10;
}

export class ListGeneralCountryDto {
  page: number;
  limit: number;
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
