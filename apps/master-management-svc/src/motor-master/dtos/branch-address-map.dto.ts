import { IsString, IsOptional, IsBoolean, IsNumber } from 'class-validator';
import { Type } from 'class-transformer';
import { ValidateNested } from 'class-validator';

// ---------------- Branch DTOs ----------------

export class CreateBranchDto {
  @IsString()
  iplBankBranchId: string;

  @IsString()
  iplBankId: string;

  @IsString()
  bankId: string;

  @IsString()
  name: string;

  @IsOptional()
  @IsString()
  code?: string;

  @IsOptional()
  @IsBoolean()
  active?: boolean;
}

export class UpdateBranchDto {
 
  @IsString()
  id: string;

  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  code?: string;

  @IsOptional()
  @IsBoolean()
  active?: boolean;
}

// ---------------- Address DTOs ----------------

export class CreateAddressDto {
  @IsString()
  addressLine1: string;

  @IsOptional()
  @IsString()
  addressLine2?: string;

  @IsOptional()
  @IsString()
  landmark?: string;

  @IsString()
  pinCodeId: string;

  @IsString()
  cityId: string;

  @IsString()
  districtId: string;

  @IsString()
  stateId: string;

  @IsString()
  countryId: string;

  @IsOptional()
  @IsNumber()
  latitude?: number;

  @IsOptional()
  @IsNumber()
  longitude?: number;
}

export class UpdateAddressDto {
  @IsOptional()
  @IsString()
  addressLine1?: string;

  @IsOptional()
  @IsString()
  addressLine2?: string;

  @IsOptional()
  @IsString()
  landmark?: string;

  @IsString()
  pinCodeId: string;

  @IsString()
  cityId: string;

  @IsString()
  districtId: string;

  @IsString()
  stateId: string;

  @IsString()
  countryId: string;

  @IsOptional()
  @IsNumber()
  latitude?: number;

  @IsOptional()
  @IsNumber()
  longitude?: number;
}

// ---------------- Wrapper DTOs ----------------

export class CreateBranchWithAddressDto {
  @ValidateNested()
  @Type(() => CreateBranchDto)
  branch: CreateBranchDto;

  @ValidateNested()
  @Type(() => CreateAddressDto)
  address: CreateAddressDto;
}
export class CreateBranchRequestDto {
  @ValidateNested()
  @Type(() => CreateBranchWithAddressDto)
  branchWithAddress: CreateBranchWithAddressDto;
}


export class UpdateBranchWithAddressDto {
  @ValidateNested()
  @Type(() => UpdateBranchDto)
  branch: UpdateBranchDto;

  @ValidateNested()
  @Type(() => UpdateAddressDto)
  address: UpdateAddressDto;
}
