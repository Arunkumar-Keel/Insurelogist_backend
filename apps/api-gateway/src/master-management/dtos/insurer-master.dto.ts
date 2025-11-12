import { ApiProperty } from '@nestjs/swagger';
import {  IsBoolean, IsInt, IsOptional, IsString, IsUrl } from 'class-validator';
import { PaginationDto } from './pagination.dto';

export class CreateInsurerDto {

  @ApiProperty({ example: 'ABC Insurance Ltd.', description: 'Name of the insurer company' })
  @IsString()
  companyName: string;

  @ApiProperty({ example: 'ABC123', description: 'Company code', required: false })
  @IsOptional()
  @IsString()
  companyCode?: string;

  @ApiProperty({ example: 'Life Insurance', description: 'Type of insurance company' })
  @IsString()
  companyType: string;

   @ApiProperty({
    type: 'string',
    format: 'binary',
    description: "Logo file for the insurer (optional)",
    required: false,
  })
   @IsOptional()
  logo?: any;

  @ApiProperty({ example: 'https://www.abcinsurance.com', description: 'Website URL of the insurer' })
  @IsOptional()
  @IsUrl()
  websiteUrl?: string;

  @ApiProperty({ example: 1, description: 'Sorting order of the insurer in lists', default: 0 })
  @IsOptional()
  @IsInt()
  sortOrder?: number;

  @ApiProperty({ example: true, description: 'Whether the insurer is active', default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class UpdateInsurerDto {

  @ApiProperty({ example: 'XYZ Insurance Ltd.', description: 'Updated name of the insurer', required: false })
  @IsOptional()
  @IsString()
  companyName?: string;

  @ApiProperty({ example: 'XYZ987', description: 'Updated company code', required: false })
  @IsOptional()
  @IsString()
  companyCode?: string;

  @ApiProperty({ example: 'General Insurance', description: 'Updated type of insurer', required: false })
  @IsOptional()
  @IsString()
  companyType?: string;

    @ApiProperty({
    type: 'string',
    format: 'binary',
    description: "update logo file for the insurer (optional)",
    required: false,
  })
   @IsOptional()
  logo?: any;

  @ApiProperty({ example: 'https://www.xyzinsurance.com', description: 'Updated website URL', required: false })
  @IsOptional()
  @IsUrl()
  websiteUrl?: string;

  @ApiProperty({ example: 2, description: 'Updated sort order', required: false })
  @IsOptional()
  @IsInt()
  sortOrder?: number;

  @ApiProperty({ example: true, description: 'Whether active or not', required: false })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}


export class InsurerMasterList extends PaginationDto {
  // @ApiPropertyOptional({ example: true, description: 'is iplIntegrated? filter',   default: undefined })
  // @IsOptional()
  // @IsBoolean({ message: 'dropdown must be a boolean value' })
  // @Transform(({ value }) => value === 'true' || value === true)
  // iplIntegrated?: boolean;
}

