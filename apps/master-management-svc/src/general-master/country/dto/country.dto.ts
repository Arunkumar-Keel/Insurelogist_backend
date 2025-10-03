import { PartialType } from "@nestjs/mapped-types";

export class CreateGeneralCountryDto {
 
  name: string;           
  code?: string;         
  displayName: string;
  active?: boolean = true;
}

export class UpdateGeneralCountryDto extends PartialType(CreateGeneralCountryDto) {}

export class SearchGeneralCountryDto {
 
  search?: string;
  page?: number = 1;
  limit?: number = 10;
}
