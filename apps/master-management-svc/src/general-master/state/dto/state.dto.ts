import { PartialType } from "@nestjs/mapped-types";

export class CreateGeneralStateDto {
  countryId: string;
  iplCountryId: string;
  name: string;
  code: string;
  displayName: string;
  active?: boolean;
  createdBy?: string;
}

export class UpdateGeneralStateDto extends PartialType(CreateGeneralStateDto) {}

export class SearchGeneralStateDto {
  search?: string;
  page?: number = 1;
  limit?: number = 10;
}
