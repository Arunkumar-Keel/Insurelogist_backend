import { PartialType } from "@nestjs/mapped-types";

export class CreateGeneralPincodeDto {
  cityId: string;
  districtId: string;
  stateId: string;
  countryId: string;
  iplCityId: string;
  iplDistrictId: string;
  iplStateId: string;
  iplCountryId: string;
  code: string;
  active?: boolean;
}

export class UpdateGeneralPincodeDto extends PartialType(CreateGeneralPincodeDto) {}

export class SearchGeneralPincodeDto {
  search?: string;
  page?: number = 1;
  limit?: number = 10;
}
