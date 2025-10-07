import { PartialType } from "@nestjs/mapped-types";
import { Type } from "class-transformer";
import { IsInt, IsOptional, IsString, Min } from "class-validator";

// Create DTO
export class CreateInsurerStateDto {
  iplInsurerId:string;
  countryId: string;
  iplStateId: string;
  insurerStateId: string;
  insurerCountryId: string;
  name: string;
  code: string;
  active?: boolean;

  
 
}

// Update DTO
export class UpdateInsurerStateDto extends PartialType(CreateInsurerStateDto) {
 
  @IsOptional()
  @IsString()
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