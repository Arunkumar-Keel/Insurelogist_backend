import { PaginationDto } from '@app/shared/dtos/pagination.dto';
import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { ArrayNotEmpty, IsArray, IsBoolean, IsInt, IsNotEmpty, IsOptional, IsString, Min } from 'class-validator';

export class InsurerRtoDto {
  @ApiProperty({ example: 'uuid-insurer-id', description: 'Global insurer ID' })
  @IsString()
  gInsurerId: string;

  @ApiProperty({ example: 'uuid-master-rto-id', description: 'Master RTO reference ID' })
  @IsString()
  mRtoId: string;

  @ApiProperty({ example: 'RTO-001', description: 'Internal RTO Code' })
  @IsString()
  code: string;

  @ApiProperty({ example: 'TN01', description: 'Official RTO code' })
  @IsString()
  rtoCode: string;

  @ApiProperty({ example: 'Chennai Central', description: 'RTO Name' })
  @IsString()
  rtoName: string;

  @ApiProperty({ example: 'uuid-region-id', description: 'RTO Region ID', required: false })
  @IsOptional()
  @IsString()
  iRtoRegionId?: string;

  @ApiProperty({ example: 'uuid-zone-id', description: 'RTO Zone ID', required: false })
  @IsOptional()
  @IsString()
  iRtoZoneId?: string;

  @ApiProperty({ example: 'uuid-city-id', description: 'Linked Insurer City ID' })
  @IsString()
  iCityId: string;

  @ApiProperty({ example: true, description: 'Is the RTO active?' })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiProperty({ example: false, description: 'Is the RTO deleted?' })
  @IsOptional()
  @IsBoolean()
  isDeleted?: boolean;

  @ApiProperty({ example: 'user-uuid', description: 'Created by user ID', required: false })
  @IsOptional()
  @IsString()
  createdBy?: string;

  @ApiProperty({ example: 'user-uuid', description: 'Updated by user ID', required: false })
  @IsOptional()
  @IsString()
  updatedBy?: string;

  @ApiProperty({ example: 'user-uuid', description: 'Deleted by user ID', required: false })
  @IsOptional()
  @IsString()
  deletedBy?: string;
}

export class CreateInsurerRtoDto extends InsurerRtoDto {}

export class UpdateInsurerRtoDto extends PartialType(CreateInsurerRtoDto) {}

export class IRtoPaginationFilters extends PaginationDto{
  @ApiPropertyOptional({  description: 'Filter by insurer City ID' })
  @IsOptional()
  @IsString()
  iCityId?: string;

  @ApiPropertyOptional({  description: 'Filter by RTO Region ID' })
  @IsOptional()
  @IsString()
  iRtoRegionId?: string;

  @ApiPropertyOptional({ description: 'Filter by RTO Zone ID' })
  @IsOptional()
  @IsString()
  iRtoZoneId?: string;
}

export class DeleteInsurerDto {
  @ApiProperty({
    description: 'Array of rto IDs to delete',
    example: ['uuid-1', 'uuid-2', 'uuid-3'],
    type: [String],
  })
  @IsArray()
  @ArrayNotEmpty()
  @IsString({ each: true })
  @IsNotEmpty({ each: true })
  ids: string[];
}