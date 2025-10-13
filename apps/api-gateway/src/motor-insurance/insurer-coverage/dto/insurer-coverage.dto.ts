import { ApiProperty, ApiPropertyOptional, PartialType } from "@nestjs/swagger";
import { Transform, Type } from "class-transformer";
import { IsBoolean, IsOptional, IsString, MaxLength, IsInt, Min, IsUUID, IsArray, ArrayNotEmpty, IsNotEmpty, IsNumber } from "class-validator";

export class CreateInsurerCoveragesDto {
  @ApiProperty({ example: 'uuid-of-insurer', description: 'Insurer ID (IPL reference)' })
  @IsString()
  iplInsurerId: string;

  @ApiProperty({ example: 'uuid-of-coverage', description: 'Coverage ID (IPL reference)' })
  @IsString()
  iplCoverageId: string;

  @ApiProperty({ example: 'uuid-of-coverage-type', description: 'Coverage Type ID (IPL reference)' })
  @IsString()
  iplCoverageTypeId: string;

  @ApiProperty({ example: 'uuid-of-product', description: 'Product ID (IPL reference)' })
  @IsString()
  iplProductId: string;

  @ApiProperty({ example: 'uuid-of-internal-product', description: 'Internal Product ID' })
  @IsString()
  internalProductId: string;

  @ApiProperty({ example: 'uuid-of-internal-policy-type', description: 'Internal Policy Type ID' })
  @IsString()
  internalPolicyTypeId: string;

  @ApiProperty({ example: 'uuid-of-internal-coverage-type', description: 'Internal Coverage Type ID' })
  @IsString()
  internalCoverageTypeId: string;

  @ApiProperty({ example: 'uuid-of-insurer-addon', description: 'Insurer Addon ID (optional)' })
  @IsString()
  @IsOptional()
  insurerAddonId?: string;

  @ApiProperty({ example: 'Fire & Theft Protection', description: 'Coverage name' })
  @IsString()
  @MaxLength(255)
  name: string;

  @ApiProperty({ example: 'COV12345', description: 'Insurer’s internal coverage ID' })
  @IsString()
  @MaxLength(255)
  insCoverageId: string;

  @ApiProperty({ example: true, description: 'Whether the coverage is active', required: false })
  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  @IsBoolean()
  active?: boolean = true;
}

export class UpdateInsurerCoveragedto extends PartialType(CreateInsurerCoveragesDto) { }


export class ListInsurerCoverageDto {
  @ApiPropertyOptional({ example: 1, description: 'Page number for pagination' })
  @IsOptional()
  @IsNumber()
  page?: number = 0;

  @ApiPropertyOptional({ example: 10, description: 'Number of items per page' })
  @IsOptional()
  @IsNumber()
  limit?: number = 0;

  @ApiPropertyOptional({ example: 'name', description: 'Field to sort by' })
  @IsOptional()
  @IsString()
  sortBy?: string = 'createdAt';

  @ApiPropertyOptional({ example: 'asc', description: 'Sort order (asc or desc)' })
  @IsOptional()
  @IsString()
  sortOrder?: 'asc' | 'desc' = 'desc';

  @ApiPropertyOptional({ example: 'fire', description: 'Search term for filtering coverages' })
  @IsOptional()
  @IsString()
  searchTerm?: string;

  @ApiPropertyOptional({ example: true, description: 'If true, only active coverages will be listed' })
  @IsOptional()
  @IsBoolean()
  active?: boolean;

  @ApiPropertyOptional({ example: false, description: 'If true, deleted records will be included' })
  @IsOptional()
  @IsBoolean()
  deleted?: boolean;

  @ApiPropertyOptional({ example: 'uuid-of-insurer', description: 'Filter by insurer ID' })
  @IsOptional()
  @IsUUID()
  iplInsurerId?: string;

  @ApiPropertyOptional({ example: 'uuid-of-product', description: 'Filter by product ID' })
  @IsOptional()
  @IsUUID()
  iplProductId?: string;

  @ApiPropertyOptional({ example: 'uuid-of-coverage-type', description: 'Filter by coverage type ID' })
  @IsOptional()
  @IsUUID()
  iplCoverageTypeId?: string;

  @ApiPropertyOptional({ example: false, description: 'If true, return for dropdown use (id, name only)' })
  @IsOptional()
  @IsBoolean()
  dropdown?: boolean;
}

export class DeleteInsurerCoverageDto {
  @ApiProperty({
    description: 'Array of coverage IDs to delete',
    example: ['uuid-1', 'uuid-2', 'uuid-3'],
    type: [String],
  })
  @IsArray()
  @ArrayNotEmpty()
  @IsString({ each: true })
  @IsNotEmpty({ each: true })
  ids: string[];
}



export class SearchGeneralCoverageDto {
  @ApiProperty({ example: 'Ins', description: 'Search term for coverages name' })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiProperty({ example: 1, description: 'Page number' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiProperty({ example: 10, description: 'Items per page' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  limit?: number = 10;
}