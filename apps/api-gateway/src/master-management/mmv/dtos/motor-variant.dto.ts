import { PaginationDto } from '@app/shared/dtos/pagination.dto';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsInt, IsOptional, IsString } from 'class-validator';

export class CreateVariantDto {
  @ApiProperty({ example: 'ZXi Plus Petrol', description: 'Variant name' })
  @IsString()
  name: string;

  @ApiProperty({ example: 'MCAT001', description: 'Motor category ID' })
  @IsString()
  motorCategoryId: string;

  @ApiProperty({ example: 'MMOD001', description: 'Motor model ID' })
  @IsString()
  motorModelId: string;

  @ApiProperty({ example: 'FUEL001', description: 'Fuel Type ID' })
  @IsString()
  fuelTypeId: string;

  @ApiPropertyOptional({ example: 'BSTYLE001', description: 'Body Style ID (optional)' })
  @IsOptional()
  @IsString()
  bodyStyleId?: string;

  @ApiProperty({ example: 'BTYPE001', description: 'Body Type ID' })
  @IsString()
  bodyTypeId: string;

  @ApiProperty({ example: 1498, description: 'Engine capacity in CC' })
  @IsInt()
  engineCapacity: number;

  @ApiProperty({ example: 5, description: 'Seat capacity' })
  @IsInt()
  seatCapacity: number;

  @ApiProperty({ example: 400, description: 'Carrying capacity in kg' })
  @IsInt()
  carryingCapacity: number;

  @ApiPropertyOptional({ example: 12345, description: 'IIB code (optional)' })
  @IsOptional()
  @IsInt()
  iibCode?: number;

  @ApiProperty({ example: 4, description: 'Number of wheels' })
  @IsInt()
  wheels: number;

  @ApiPropertyOptional({ example: 2023, description: 'Launch year (optional)' })
  @IsOptional()
  @IsInt()
  launchYear?: number;

  @ApiPropertyOptional({ example: 'Maruti-Swift-ZXiPlus', description: 'Normalized MMV (optional)' })
  @IsOptional()
  @IsString()
  normalizedMmv?: string;

  @ApiPropertyOptional({ example: true, description: 'Active status (default: true)' })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class UpdateVariantDto {
  @ApiProperty({ example: 'ZXi Plus Petrol', description: 'Variant name' })
  @IsOptional()
  @IsString()
  name: string;

  @ApiProperty({ example: 'MCAT001', description: 'Motor category ID' })
  @IsOptional()
  @IsString()
  motorCategoryId: string;

  @ApiProperty({ example: 'MMOD001', description: 'Motor model ID' })
  @IsOptional()
  @IsString()
  motorModelId: string;

  @ApiProperty({ example: 'FUEL001', description: 'Fuel Type ID' })
  @IsOptional()
  @IsString()
  fuelTypeId: string;

  @ApiPropertyOptional({ example: 'BSTYLE001', description: 'Body Style ID (optional)' })
  @IsOptional()
  @IsString()
  bodyStyleId?: string;

  @ApiProperty({ example: 'BTYPE001', description: 'Body Type ID' })
  @IsOptional()
  @IsString()
  bodyTypeId: string;

  @ApiProperty({ example: 1498, description: 'Engine capacity in CC' })
  @IsOptional()
  @IsInt()
  engineCapacity: number;

  @ApiProperty({ example: 5, description: 'Seat capacity' })
  @IsOptional()
  @IsInt()
  seatCapacity: number;

  @ApiProperty({ example: 400, description: 'Carrying capacity in kg' })
  @IsOptional()
  @IsInt()
  carryingCapacity: number;

  @ApiPropertyOptional({ example: 12345, description: 'IIB code (optional)' })
  @IsOptional()
  @IsInt()
  iibCode?: number;

  @ApiProperty({ example: 4, description: 'Number of wheels' })
  @IsOptional()
  @IsInt()
  wheels: number;

  @ApiPropertyOptional({ example: 2023, description: 'Launch year (optional)' })
  @IsOptional()
  @IsInt()
  launchYear?: number;

  @ApiPropertyOptional({ example: 'Maruti-Swift-ZXiPlus', description: 'Normalized MMV (optional)' })
  @IsOptional()
  @IsString()
  normalizedMmv?: string;

  @ApiPropertyOptional({ example: true, description: 'Active status (default: true)' })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
export class ListVariantsDto extends PaginationDto {

  @ApiPropertyOptional({ description: "Filter by motor model ID" })
  @IsOptional()
  @IsString()
  motorModelId?: string;

  @ApiPropertyOptional({ description: "Filter by motor category ID" })
  @IsOptional()
  @IsString()
  motorCategoryId?: string;

  @ApiPropertyOptional({ description: "Filter by fuel type ID" })
  @IsOptional()
  @IsString()
  fuelTypeId?: string;


}