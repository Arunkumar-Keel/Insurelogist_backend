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
  @ApiProperty({ example: 'GINS001', description: 'Global Insurer ID' })
  @IsString()
  gInsurerId: string;

  @ApiProperty({ example: 'GPIN001', description: 'Global Pincode ID' })
  @IsString()
  gPincodeId: string;

  @ApiProperty({ example: 'P001', description: 'Insurer specific code or ID' })
  @IsString()
  code: string;

  @ApiProperty({ example: '110001', description: 'Actual Pincode value' })
  @IsString()
  pinCode: string;

  @ApiProperty({ example: 'ICITY001', description: 'Internal City ID (relation)' })
  @IsString()
  iCityId: string;

  @ApiProperty({ example: true, description: 'Is active flag', required: false })
  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  @IsBoolean()
  isActive?: boolean = true;

  @ApiProperty({ example: false, description: 'Is deleted flag', required: false })
  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  @IsBoolean()
  isDeleted?: boolean = false;

  @ApiProperty({ example: 'admin', description: 'Record created by', required: false })
  @IsOptional()
  @IsString()
  createdBy?: string;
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

  @ApiProperty({ example: 'ICITY001', description: 'Filter by city ID', required: false })
  @IsOptional()
  @IsString()
  iCityId?: string;

  @ApiProperty({ example: 'GINS001', description: 'Filter by insurer ID', required: false })
  @IsOptional()
  @IsString()
  gInsurerId?: string;

  @ApiProperty({ example: '110001', description: 'Filter by pincode value', required: false })
  @IsOptional()
  @IsString()
  pinCode?: string;

  @ApiProperty({ example: 'code', description: 'Sort by field', required: false })
  @IsOptional()
  @IsString()
  sortBy?: string = 'createdAt';

  @ApiProperty({ example: 'desc', description: 'Sort order', required: false })
  @IsOptional()
  @IsString()
  sortOrder?: 'asc' | 'desc' = 'desc';

  @ApiProperty({ example: '110', description: 'Search term', required: false })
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
