import { PartialType } from "@nestjs/mapped-types";
import { Type } from "class-transformer";
import { IsInt, IsOptional, IsString, Min } from "class-validator";

// Create DTO
export class CreateInsurerStateDto {
  gInsurerId: string;
  gStateId: string;
  iCountryId: string;
  code: string;
  name: string;
  stateCode: string;
  isActive?: boolean;
  createdBy?: string;
}

// Update DTO
export class UpdateInsurerStateDto extends PartialType(CreateInsurerStateDto) {
  updatedBy?: string;
}

// Pagination DTO 
export class PaginationDto {
 
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

 
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  limit?: number = 10;
}