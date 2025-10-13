import { PartialType } from "@nestjs/mapped-types";

export class CreateGeneralCountryDto {
 
  name: string;           
  code?: string;         
  active?: boolean;
}

export class UpdateGeneralCountryDto extends PartialType(CreateGeneralCountryDto) {}

export class SearchGeneralCountryDto {
 
  search?: string;
  page?: number = 1;
  limit?: number = 10;
}
