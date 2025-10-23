import { PartialType } from "@nestjs/mapped-types";


export class CreateInsurerCityDto {
  gInsurerId: string;
  gCityId: string;
  code: string;
  name: string;
  iDistrictId: string;
  isActive?: boolean;
  createdBy?: string;
  updatedBy?: string;
}

export class UpdateInsurerCityDto extends PartialType(CreateInsurerCityDto) {}


export class ListInsurerCityDto {
 
  page?: number = 1;
  limit?: number = 10;
}
