import { PaginationDto } from '@app/shared/dtos/pagination.dto';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { 
  ArrayNotEmpty, 
  IsArray, 
  IsBoolean, 
  IsInt, 
  IsOptional, 
  IsString, 
  IsUUID, 
  Min 
} from 'class-validator';
import { Transform, Type } from 'class-transformer';

export class CreateInsurerVariantDto {
  @ApiProperty({ description: 'General insurer ID' })
  @IsString()
  @IsUUID()
  gInsurerId: string;

  @ApiProperty({ description: 'Master variant ID' })
  @IsString()
  @IsUUID()
  mVariantId: string;

  @ApiProperty({ description: 'Variant code' })
  @IsString()
  code: string;

  @ApiProperty({ description: 'Variant name' })
  @IsString()
  name: string;

  @ApiProperty({ description: 'Insurer model ID' })
  @IsString()
  @IsUUID()
  iModelId: string;

  @ApiProperty({ description: 'Insurer fuel type ID' })
  @IsString()
  @IsUUID()
  iFuelTypeId: string;

  @ApiPropertyOptional({ description: 'Insurer body type ID' })
  @IsOptional()
  @IsString()
  @IsUUID()
  iBodyTypeId?: string;

  @ApiPropertyOptional({ description: 'Insurer body style ID' })
  @IsOptional()
  @IsString()
  @IsUUID()
  iBodyStyleId?: string;

  @ApiPropertyOptional({ description: 'Engine capacity in CC' })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Type(() => Number)
  engineCapacity?: number;

  @ApiPropertyOptional({ description: 'Seat capacity' })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Type(() => Number)
  seatCapacity?: number;

  @ApiPropertyOptional({ description: 'Carrying capacity in kg' })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Type(() => Number)
  carryingCapacity?: number;

  @ApiPropertyOptional({ description: 'Number of wheels' })
  @IsOptional()
  @IsInt()
  @Min(2)
  @Type(() => Number)
  wheels?: number;

  @ApiPropertyOptional({ description: 'Launch year' })
  @IsOptional()
  @IsInt()
  @Min(1900)
  @Type(() => Number)
  launchYear?: number;

  @ApiPropertyOptional({ description: 'Active status', default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class UpdateInsurerVariantDto {
  @ApiProperty({ description: 'General insurer ID' })
  @IsString()
  @IsOptional()
  @IsUUID()
  gInsurerId?: string;

  @ApiProperty({ description: 'Master variant ID' })
  @IsString()
  @IsOptional()
  @IsUUID()
  mVariantId?: string;

  @ApiPropertyOptional({ description: 'Variant code' })
  @IsOptional()
  @IsString()
  code?: string;

  @ApiPropertyOptional({ description: 'Variant name' })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional({ description: 'Insurer model ID' })
  @IsOptional()
  @IsString()
  @IsUUID()
  iModelId?: string;

  @ApiPropertyOptional({ description: 'Insurer fuel type ID' })
  @IsOptional()
  @IsString()
  @IsUUID()
  iFuelTypeId?: string;

  @ApiPropertyOptional({ description: 'Insurer body type ID' })
  @IsOptional()
  @IsString()
  @IsUUID()
  iBodyTypeId?: string;

  @ApiPropertyOptional({ description: 'Insurer body style ID' })
  @IsOptional()
  @IsString()
  @IsUUID()
  iBodyStyleId?: string;

  @ApiPropertyOptional({ description: 'Engine capacity in CC' })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Type(() => Number)
  engineCapacity?: number;

  @ApiPropertyOptional({ description: 'Seat capacity' })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Type(() => Number)
  seatCapacity?: number;

  @ApiPropertyOptional({ description: 'Carrying capacity in kg' })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Type(() => Number)
  carryingCapacity?: number;

  @ApiPropertyOptional({ description: 'Number of wheels' })
  @IsOptional()
  @IsInt()
  @Min(2)
  @Type(() => Number)
  wheels?: number;

  @ApiPropertyOptional({ description: 'Launch year' })
  @IsOptional()
  @IsInt()
  @Min(1900)
  @Type(() => Number)
  launchYear?: number;

  @ApiPropertyOptional({ description: 'Active status' })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class InsurerVariantFilterDto extends PaginationDto {
  @ApiPropertyOptional({ description: 'Filter by general insurer ID' })
  @IsOptional()
  @IsString()
  @IsUUID()
  gInsurerId?: string;

  @ApiPropertyOptional({ description: 'Filter by master variant ID' })
  @IsOptional()
  @IsString()
  @IsUUID()
  mVariantId?: string;

  @ApiPropertyOptional({ description: 'Filter by model ID' })
  @IsOptional()
  @IsString()
  @IsUUID()
  iModelId?: string;

  @ApiPropertyOptional({ description: 'Filter by fuel type ID' })
  @IsOptional()
  @IsString()
  @IsUUID()
  iFuelTypeId?: string;

  @ApiPropertyOptional({ description: 'Filter by body type ID' })
  @IsOptional()
  @IsString()
  @IsUUID()
  iBodyTypeId?: string;

  @ApiPropertyOptional({ description: 'Filter by body style ID' })
  @IsOptional()
  @IsString()
  @IsUUID()
  iBodyStyleId?: string;

  @ApiPropertyOptional({ description: 'Filter by variant code' })
  @IsOptional()
  @IsString()
  code?: string;

  @ApiPropertyOptional({ description: 'Search by variant name' })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional({ description: 'Filter by launch year' })
  @IsOptional()
  @IsInt()
  @Type(() => Number)
  launchYear?: number;

  @ApiPropertyOptional({ description: 'Include deleted records', default: false })
  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  @IsBoolean()
  includeDeleted?: boolean;
}

export class BulkDeleteInsurerVariantDto {
  @ApiProperty({ description: 'Array of variant IDs to delete', type: [String] })
  @IsArray()
  @ArrayNotEmpty()
  @IsString({ each: true })
  @IsUUID('4', { each: true })
  ids: string[];
}