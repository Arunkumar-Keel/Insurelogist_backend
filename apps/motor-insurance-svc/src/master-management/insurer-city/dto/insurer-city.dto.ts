import { PartialType } from "@nestjs/mapped-types";


export class CreateInsurerCityDto {
  iplInsurerId: string;
  iplCityId: string;
  insurerDistrictId: string;
  districtId: string;
  insurerCityId: string;
  name: string;
}

export class UpdateInsurerCityDto extends PartialType(CreateInsurerCityDto) {}


export class ListInsurerCityDto {
 
  page?: number = 1;
  limit?: number = 10;
}
