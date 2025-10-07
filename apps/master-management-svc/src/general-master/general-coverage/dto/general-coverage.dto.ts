import { PartialType } from "@nestjs/mapped-types";

export class CreateGeneralCoveragesDto {
  name: string;
  description: string;
  coverageTypeId: string;
  iplCoverageTypeId: string;
  autoApply: boolean;
  mandatory: boolean;
  active?: boolean;
  productId: string;
  policyTypeId: string;
  iplPolicyTypeId?: string;

}


export class UpdateCoveragedto extends PartialType(CreateGeneralCoveragesDto) { }





export class SearchGeneralCoverageDto {
  search?: string;
  page?: number = 1;
  limit?: number = 10;
}