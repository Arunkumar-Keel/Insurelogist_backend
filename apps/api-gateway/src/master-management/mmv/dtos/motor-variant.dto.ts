import { PaginationDto } from '@app/shared/dtos/pagination.dto';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsIn, IsInt, IsOptional, IsString } from 'class-validator';

export class CreateVariantDto {
  @ApiProperty({ description: 'Variant name' })
  @IsString()
  name: string;

  @ApiProperty({ description: 'Motor category ID' })
  @IsString()
  motorCategoryId: string;

  @ApiProperty({ description: 'Motor model ID' })
  @IsString()
  motorModelId: string;

  @ApiProperty({ description: 'Fuel Type ID' })
  @IsString()
  fuelTypeId: string;
@ApiProperty({ description: 'Motor category ID' })
  @IsOptional()
@IsString()
  bodyStyleId: string;
  @ApiProperty({ description: 'Body Type ID' })
  @IsString()
  bodyTypeId: string;

  // @ApiProperty({ description: 'Body Style ID' })
  // @IsString()
  // bodyStyleId: string;

  @ApiProperty({ description: 'Engine capacity in CC' })
  @IsInt()
  engineCapacity: number;

  @ApiProperty({ description: 'Seat capacity' })
  @IsInt()
  seatCapacity: number;

  @ApiProperty({ description: 'Carrying capacity in kg' })
  @IsInt()
  carryingCapacity: number;

  @ApiPropertyOptional({ description: 'IIB code' })
  @IsOptional()
  @IsInt()
  iibCode: number;

  @ApiProperty({ description: 'Number of wheels' })
  @IsInt()
  wheels: number;

  @ApiPropertyOptional({ description: 'Launch year' })
  @IsOptional()
  @IsInt()
  launchYear?: number;

  @ApiPropertyOptional({ description: 'Normalized MMV' })
  @IsOptional()
  @IsString()
  normalizedMmv?: string;

  @ApiPropertyOptional({ description: 'Active status', default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({ description: 'Created by user ID' })
  @IsOptional()
  @IsString()
  createdBy?: string;

  @ApiPropertyOptional({ description: 'Updated by user ID' })
  @IsOptional()
  @IsString()
  updatedBy?: string;
}

export class UpdateVariantDto {
  @ApiProperty({ example: 'XZ+ Petrol', description: 'Updated name of the vehicle variant', required: false })
  name?: string;

  @ApiProperty({
    example: 'IPLVC0002',
    description: 'Updated vehicle category ID',
    required: false,
  })
  iplVehicleCategoryId?: string;

  @ApiProperty({
    example: 'IPLMO0002',
    description: 'Updated Model ID for this variant',
    required: false,
  })
  iplModelId?: string;

  @ApiProperty({
    example: 2024,
    description: 'Updated launch year',
    required: false,
  })
  launchYear?: number;

  @ApiProperty({ example: false, description: 'Updated active status', required: false })
  active?: boolean;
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