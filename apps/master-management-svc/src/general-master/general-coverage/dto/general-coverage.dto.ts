import { PartialType } from "@nestjs/mapped-types";

export class CreateGeneralCoveragesDto {
  name: string;
  description?: string;

  coverageTypeKey: string;
  productKey: string;
  policyTypeKey: string;

  autoApply?: boolean;
  mandatory?: boolean;
  active?: boolean;
}


export class UpdateCoveragedto extends PartialType(CreateGeneralCoveragesDto) { }





export class SearchGeneralCoverageDto {
  search?: string;
  page?: number = 1;
  limit?: number = 10;
}