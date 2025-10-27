import { PartialType } from "@nestjs/mapped-types";

export class CreateGeneralCityDto {
  districtId: string;
  name: string;
  displayName?: string;
  isActive?: boolean;
}


// Update DTO extends Create DTO
export class UpdateGeneralCityDto extends PartialType(CreateGeneralCityDto) { }


export class ListGeneralCityDto {
   page?: number;
  limit?: number;
 countryId?: string;
  stateId?: string;
 districtId?: string;
  isActive?: boolean;
  createdBy?: string;
  updatedBy?: string;
 deleted?: boolean;

  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  searchTerm?: string;
   dropdown?: boolean;
}
// Search DTO
export class SearchGeneralCityDto {
 
 
  search?: string;
  page?: number = 1;
  limit?: number = 10;
}