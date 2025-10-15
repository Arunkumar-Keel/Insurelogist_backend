import { PartialType } from "@nestjs/mapped-types";

export class CreateInsurerDiscountDto {
  name: string;
  iplInsurerId: string;
  insDiscountId: string;
  internalProductId: string;
  iplProductId: string;
  insurerAddonId: string;
  internalPolicyTypeId: string;
  iplPolicyTypeId: string;
  active: boolean;
}



export class UpdateInsurerDiscountDto extends PartialType(CreateInsurerDiscountDto) { }

export class ListDiscountDto {
  page: number =0;
  limit: number = 0;
  productId: string;
  policyTypeId: string;
  sortBy?: string = "createdAt"
  sortOrder?: 'asc' | 'desc' = 'desc';
  searchTerm?: string;
  active?: boolean;
  dropdown?: boolean;


}

export class DeleteDiscountDto {
  ids: string[];
}
