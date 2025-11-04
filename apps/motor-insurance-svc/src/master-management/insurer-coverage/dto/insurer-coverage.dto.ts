import { PartialType } from '@nestjs/mapped-types';
import { Transform } from 'class-transformer';
import { IsBoolean, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateInsurerCoverageDto {
  @IsString()
  gInsurerId: string;

  @IsString()
  gCoverageId: string;

  @IsString()
  gCoverageTypeId: string;

  @IsString()
  @MaxLength(255)
  name: string;

  @IsString()
  @MaxLength(50)
  code: string;

  @IsString()
  gProductId : string;

  @IsString()
  gPolicyTypeId : string;

  @IsString()
  iCoverageId : string;

  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  @IsBoolean()
  isActive?: boolean = true;
}

export class UpdateInsurerCoverageDto extends PartialType(CreateInsurerCoverageDto) {}
