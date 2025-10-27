import { PartialType } from "@nestjs/mapped-types";

export class CreateVariantDto {
  name: string;
  motorCategoryId: string;
  motorModelId: string;
  fuelTypeId: string;
  bodyTypeId: string;
  bodyStyleId?:string;
  engineCapacity: number;
  seatCapacity: number;
  carryingCapacity: number;
  iibCode: number;
  wheels: number;
  launchYear?: number;
  normalizedMmv?: string;
  isActive?: boolean;
  createdBy?: string;
  updatedBy?: string;
}

export class UpdateVariantDto extends PartialType(CreateVariantDto) {}

export class ListVariantsDto {
  page?: number;
  limit?: number;
  isActive?: boolean;
  motorModelId?: string;
  motorCategoryId?: string;
  fuelTypeId?: string;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
  searchTerm?: string;
  dropdown?: boolean;
}