import { PartialType } from "@nestjs/mapped-types";
import { Transform } from "class-transformer";
import {
  IsBoolean,
  IsOptional,
  IsString,
  MaxLength,
} from "class-validator";

export class CreateInsurerCoverageDto {
  @IsString()
  iplInsurerId: string;

  @IsString()
  iplCoverageId: string;

  @IsString()
  internalCoverageTypeId: string;

  @IsString()
  @MaxLength(255)
  name: string;

  @IsString()
  @MaxLength(255)
  insCoverageId: string;

  @IsString()
  iplCoverageTypeId: string;

  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  @IsBoolean()
  active?: boolean = true;

  // --- Mapping Fields ---
  @IsString()
  internalProductId: string;

  @IsString()
  iplProductId: string;

  @IsString()
  internalPolicyTypeId: string;

  @IsOptional()
  @IsString()
  iplPolicyTypeId?: string;

  @IsOptional()
  @IsString()
  insurerAddonId?: string;
}
export class UpdateInsurerCoverageDto {
  id?: string;  
  iplInsurerId?: string;
  iplCoverageId?: string;
  internalCoverageTypeId?: string;
  name?: string;
  insCoverageId?: string;
  active?: boolean;
  iplCoverageTypeId?: string;
  internalProductId?: string;
  iplProductId?: string;
  internalPolicyTypeId?: string;
  iplPolicyTypeId?: string;
  insurerAddonId?: string;
}
