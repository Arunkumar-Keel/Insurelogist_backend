import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsInt, IsOptional, IsString, IsUrl } from 'class-validator';
import { Transform, Type } from 'class-transformer';
import { PaginationDto } from './pagination.dto';

export class CreateInsurerDto {
  @ApiProperty({ example: 'ABC Insurance Ltd.', description: 'Name of the insurer company' })
  @IsString()
  companyName: string;

  @ApiPropertyOptional({ example: 'ABC123', description: 'Company code' })
  @IsOptional()
  @IsString()
  companyCode?: string;

  @ApiProperty({ example: 'Life Insurance', description: 'Type of insurance company' })
  @IsString()
  companyType: string;

  @ApiPropertyOptional({
    type: 'string',
    format: 'binary',
    description: 'Logo file for the insurer (optional)',
  })
  @IsOptional()
  logo?: any;

  @ApiPropertyOptional({ example: 'https://www.abcinsurance.com', description: 'Website URL of the insurer' })
  @IsOptional()
  @IsUrl()
  websiteUrl?: string;

  @ApiPropertyOptional({ example: 1, description: 'Sorting order of the insurer in lists', default: 0 })
  @IsOptional()
  @IsInt()
  @Type(() => Number)
  @Transform(({ value }) => (value !== undefined && value !== null && value !== '' ? parseInt(value, 10) : undefined))
  sortOrder?: number;

  @ApiPropertyOptional({ example: true, description: 'Whether the insurer is active', default: true })
  @IsOptional()
  @IsBoolean()
  @Transform(({ value }) => {
    if (value === 'true' || value === true) return true;
    if (value === 'false' || value === false) return false;
    return value;
  })
  isActive?: boolean;

  @ApiPropertyOptional({ example: true, description: 'Whether the insurer supports motor insurance' })
  @IsOptional()
  @IsBoolean()
  @Transform(({ value }) => {
    if (value === 'true' || value === true) return true;
    if (value === 'false' || value === false) return false;
    return value;
  })
  isMotor?: boolean;

  @ApiPropertyOptional({ example: true, description: 'Whether the insurer supports health insurance' })
  @IsOptional()
  @IsBoolean()
  @Transform(({ value }) => {
    if (value === 'true' || value === true) return true;
    if (value === 'false' || value === false) return false;
    return value;
  })
  isHealth?: boolean;
}

export class UpdateInsurerDto {
  @ApiPropertyOptional({ example: 'XYZ Insurance Ltd.', description: 'Updated name of the insurer' })
  @IsOptional()
  @IsString()
  companyName?: string;

  @ApiPropertyOptional({ example: 'XYZ987', description: 'Updated company code' })
  @IsOptional()
  @IsString()
  companyCode?: string;

  @ApiPropertyOptional({ example: 'General Insurance', description: 'Updated type of insurer' })
  @IsOptional()
  @IsString()
  companyType?: string;

  @ApiPropertyOptional({
    type: 'string',
    format: 'binary',
    description: 'Update logo file for the insurer (optional)',
  })
  @IsOptional()
  logo?: any;

  @ApiPropertyOptional({ example: 'https://www.xyzinsurance.com', description: 'Updated website URL' })
  @IsOptional()
  @IsUrl()
  websiteUrl?: string;

  @ApiPropertyOptional({ example: 2, description: 'Updated sort order' })
  @IsOptional()
  @IsInt()
  @Type(() => Number)
  @Transform(({ value }) => (value !== undefined && value !== null && value !== '' ? parseInt(value, 10) : undefined))
  sortOrder?: number;

  @ApiPropertyOptional({ example: true, description: 'Whether active or not' })
  @IsOptional()
  @IsBoolean()
  @Transform(({ value }) => {
    if (value === 'true' || value === true) return true;
    if (value === 'false' || value === false) return false;
    return value;
  })
  isActive?: boolean;

  @ApiPropertyOptional({ example: true, description: 'Whether the insurer supports motor insurance' })
  @IsOptional()
  @IsBoolean()
  @Transform(({ value }) => {
    if (value === 'true' || value === true) return true;
    if (value === 'false' || value === false) return false;
    return value;
  })
  isMotor?: boolean;

  @ApiPropertyOptional({ example: true, description: 'Whether the insurer supports health insurance' })
  @IsOptional()
  @IsBoolean()
  @Transform(({ value }) => {
    if (value === 'true' || value === true) return true;
    if (value === 'false' || value === false) return false;
    return value;
  })
  isHealth?: boolean;
}

export class InsurerMasterList extends PaginationDto {
  @ApiPropertyOptional({ example: true, description: 'isMotor filter', default: undefined })
  @IsOptional()
  @IsBoolean({ message: 'isMotor must be a boolean value' })
  @Transform(({ value }) => value === 'true' || value === true)
  isMotor?: boolean;

  @ApiPropertyOptional({ example: true, description: 'isHealth filter', default: undefined })
  @IsOptional()
  @IsBoolean({ message: 'isHealth must be a boolean value' })
  @Transform(({ value }) => value === 'true' || value === true)
  isHealth?: boolean;
}

