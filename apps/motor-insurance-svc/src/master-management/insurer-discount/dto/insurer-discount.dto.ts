import { PartialType } from "@nestjs/mapped-types";

export class CreateInsurerDiscountDto {
  name: string;
  code: string;
  gInsurerId: string;
  gDiscountId: string;
  gProductId : string;
  gPolicyTypeId : string;
  isActive?: boolean = true;
  createdBy?: string;
}

export class UpdateInsurerDiscountDto extends PartialType(CreateInsurerDiscountDto) {
  updatedBy?: string;
}

export class ListDiscountDto {
  page: number = 0;
  limit: number = 0;
  sortBy?: string = "createdAt";
  sortOrder?: 'asc' | 'desc' = 'desc';
  searchTerm?: string;
  isActive?: boolean;
  dropdown?: boolean;
  gDiscountId?:string;
  gInsurerId?:string;
  gPolicyTypeId?:string;
  gProductId?:string;
}

export class DeleteDiscountDto {
  ids: string[];
}
