import { ApiProperty } from "@nestjs/swagger";
import { IsBoolean, IsInt, IsOptional, IsString } from "class-validator";

export class CreateVariantDto {
  @ApiProperty({ description: 'IPL Variant ID' })
  @IsString()
  iplVariantId: string;

  @ApiProperty({ description: 'Variant name' })
  @IsString()
  name: string;

  @ApiProperty({ description: 'IPL Vehicle Category ID' })
  @IsString()
  iplVehicleCategoryId: string;

  @ApiProperty({ description: 'IPL Model ID' })
  @IsString()
  iplModelId: string;

  @ApiProperty({ description: 'Fuel Type ID' })
  @IsString()
  fuelTypeId: string;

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

  @ApiProperty({ description: 'IIB code' })
  @IsInt()
  iibCode: number;

  @ApiProperty({ description: 'Number of wheels' })
  @IsInt()
  wheels: number;

  @ApiProperty({ description: 'Launch year', required: false })
  @IsOptional()
  @IsInt()
  launchYear?: number;

  @ApiProperty({ description: 'Normalized MMV', required: false })
  @IsOptional()
  @IsString()
  normalizedMmv?: string;

  @ApiProperty({ description: 'Active status', required: false, default: true })
  @IsOptional()
  @IsBoolean()
  active?: boolean;

  @ApiProperty({ description: 'Created by user ID', required: false })
  @IsOptional()
  @IsString()
  createdBy?: string;

  @ApiProperty({ description: 'Updated by user ID', required: false })
  @IsOptional()
  @IsString()
  updatedBy?: string;
}
export class UpdateVariantDto {
  @ApiProperty({ description: 'Variant name', required: false })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiProperty({ description: 'IPL Vehicle Category ID', required: false })
  @IsOptional()
  @IsString()
  iplVehicleCategoryId?: string;

  @ApiProperty({ description: 'IPL Model ID', required: false })
  @IsOptional()
  @IsString()
  iplModelId?: string;

  @ApiProperty({ description: 'Fuel Type ID', required: false })
  @IsOptional()
  @IsString()
  fuelTypeId?: string;

  @ApiProperty({ description: 'Body Type ID', required: false })
  @IsOptional()
  @IsString()
  bodyTypeId?: string;

  // @ApiProperty({ description: 'Body Style ID', required: false })
  // @IsOptional()
  // @IsString()
  // bodyStyleId?: string;

  @ApiProperty({ description: 'Engine capacity in CC', required: false })
  @IsOptional()
  @IsInt()
  engineCapacity?: number;

  @ApiProperty({ description: 'Seat capacity', required: false })
  @IsOptional()
  @IsInt()
  seatCapacity?: number;

  @ApiProperty({ description: 'Carrying capacity in kg', required: false })
  @IsOptional()
  @IsInt()
  carryingCapacity?: number;

  @ApiProperty({ description: 'IIB code', required: false })
  @IsOptional()
  @IsInt()
  iibCode?: number;

  @ApiProperty({ description: 'Number of wheels', required: false })
  @IsOptional()
  @IsInt()
  wheels?: number;

  @ApiProperty({ description: 'Launch year', required: false })
  @IsOptional()
  @IsInt()
  launchYear?: number;

  @ApiProperty({ description: 'Normalized MMV', required: false })
  @IsOptional()
  @IsString()
  normalizedMmv?: string;

  @ApiProperty({ description: 'Active status', required: false })
  @IsOptional()
  @IsBoolean()
  active?: boolean;

  @ApiProperty({ description: 'Deleted status', required: false })
  @IsOptional()
  @IsBoolean()
  deleted?: boolean;

  @ApiProperty({ description: 'Updated by user ID', required: false })
  @IsOptional()
  @IsString()
  updatedBy?: string;
}