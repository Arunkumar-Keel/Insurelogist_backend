import { PartialType } from "@nestjs/mapped-types";

export class CreateInsurerCountryDto {
  name: string;
  code: string;
  iplInsurerId: string;
  iplCountryId:string;
  insurerCountryId: string; 
  active?: boolean;
}


export class UpdateInsurerCountryDto extends PartialType(CreateInsurerCountryDto) {}

