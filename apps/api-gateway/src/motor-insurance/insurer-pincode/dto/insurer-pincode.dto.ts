import { ApiProperty, PartialType } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  ArrayNotEmpty,
  IsArray,
  IsBoolean,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
} from 'class-validator';

export class CreateInsurerPincodeDto {
  @ApiProperty({  description: 'Global Insurer ID' })
  @IsString()
  gInsurerId: string;

  @ApiProperty({  description: 'Global Pincode ID' })
  @IsString()
  gPincodeId: string;

  @ApiProperty({  description: 'Insurer specific code or ID' })
  @IsString()
  code: string;

  @ApiProperty({  description: 'Actual Pincode value' })
  @IsString()
  pinCode: string;

  @ApiProperty({  description: 'Internal City ID (relation)' })
  @IsString()
  iCityId: string;

  @ApiProperty({ example: true, description: 'Is active flag', required: false })
  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  @IsBoolean()
  isActive?: boolean = true;
}

export class UpdateInsurerPincodeDto extends PartialType(CreateInsurerPincodeDto) {}

export class ListInsurerPincodeDto {
  @ApiProperty({ example: 1, description: 'Page number', required: false })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  page?: number = 1;

  @ApiProperty({ example: 10, description: 'Items per page', required: false })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  limit?: number = 10;

  @ApiProperty({  description: 'Filter by city ID', required: false })
  @IsOptional()
  @IsString()
  iCityId?: string;

  @ApiProperty({  description: 'Filter by insurer ID', required: false })
  @IsOptional()
  @IsString()
  gInsurerId?: string;

  @ApiProperty({  description: 'Filter by pincode value', required: false })
  @IsOptional()
  @IsString()
  pinCode?: string;

  @ApiProperty({  description: 'Sort by field', required: false })
  @IsOptional()
  @IsString()
  sortBy?: string = 'createdAt';

  @ApiProperty({ example: 'desc', description: 'Sort order', required: false })
  @IsOptional()
  @IsString()
  sortOrder?: 'asc' | 'desc' = 'desc';

  @ApiProperty({ description: 'Search term', required: false })
  @IsOptional()
  @IsString()
  searchTerm?: string;

  @ApiProperty({ example: true, description: 'Filter by active flag', required: false })
  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  @IsBoolean()
  isActive?: boolean;

  @ApiProperty({ example: false, description: 'Dropdown flag', required: false })
  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  @IsBoolean()
  dropdown?: boolean;
}

export class DeletePincodeDto {
  @ApiProperty({
    description: 'Array of pincode IDs to delete',
    example: ['uuid-1', 'uuid-2', 'uuid-3'],
    type: [String],
  })
  @IsArray()
  @ArrayNotEmpty()
  @IsString({ each: true })
  @IsNotEmpty({ each: true })
  ids: string[];
}
