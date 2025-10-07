import { PartialType } from "@nestjs/mapped-types";

export class CreateGeneralCityDto {
  districtId: string;
  iplDistrictId: string;
  name: string;
  displayName?: string;
  active?: boolean;
}


// Update DTO extends Create DTO
export class UpdateGeneralCityDto extends PartialType(CreateGeneralCityDto) { }

// Search DTO
export class SearchGeneralCityDto {
 
 
  search?: string;
  page?: number = 1;
  limit?: number = 10;
}