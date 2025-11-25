import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsBoolean,
  IsNumber,
  IsEnum,
  IsArray,
  ArrayNotEmpty,
  Min,
  IsObject,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateFormUiSchemaDto {
  @ApiProperty({ description: 'Blueprint ID' })
  @IsString()
  @IsNotEmpty()
  blueprintId: string;

  @ApiProperty({ description: 'Schema version' })
  @IsString()
  @IsNotEmpty()
  version: string;

  @ApiProperty({ description: 'UI Schema configuration' })
  @IsObject()
  @IsNotEmpty()
  uiSchema: any;

  @ApiPropertyOptional({ description: 'Active status', default: true })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}

export class UpdateFormUiSchemaDto {
  @ApiPropertyOptional({ description: 'Blueprint ID' })
  @IsString()
  @IsOptional()
  blueprintId?: string;

  @ApiPropertyOptional({ description: 'Schema version' })
  @IsString()
  @IsOptional()
  version?: string;

  @ApiPropertyOptional({ description: 'UI Schema configuration' })
  @IsObject()
  @IsOptional()
  uiSchema?: any;

  @ApiPropertyOptional({ description: 'Active status' })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;

}

export class ListFormUiSchemaDto {
  @ApiPropertyOptional({ description: 'Page number', default: 1, minimum: 1 })
  @IsNumber()
  @Min(1)
  @IsOptional()
  @Type(() => Number)
  page?: number;

  @ApiPropertyOptional({ description: 'Items per page', default: 10, minimum: 1 })
  @IsNumber()
  @Min(1)
  @IsOptional()
  @Type(() => Number)
  limit?: number;

  @ApiPropertyOptional({ description: 'Filter by active status' })
  @IsBoolean()
  @IsOptional()
  @Type(() => Boolean)
  isActive?: boolean;

  @ApiPropertyOptional({ description: 'Filter by deleted status' })
  @IsBoolean()
  @IsOptional()
  @Type(() => Boolean)
  isDeleted?: boolean;

  @ApiPropertyOptional({ description: 'Filter by blueprint ID' })
  @IsString()
  @IsOptional()
  blueprintId?: string;

  @ApiPropertyOptional({ description: 'Filter by version' })
  @IsString()
  @IsOptional()
  version?: string;

  @ApiPropertyOptional({ description: 'Filter by creator user ID' })
  @IsString()
  @IsOptional()
  createdBy?: string;

  @ApiPropertyOptional({ description: 'Filter by updater user ID' })
  @IsString()
  @IsOptional()
  updatedBy?: string;

  @ApiPropertyOptional({ description: 'Field to sort by' })
  @IsString()
  @IsOptional()
  sortBy?: string;

  @ApiPropertyOptional({ description: 'Sort order', enum: ['asc', 'desc'] })
  @IsEnum(['asc', 'desc'])
  @IsOptional()
  sortOrder?: 'asc' | 'desc';

  @ApiPropertyOptional({ description: 'Search term for filtering' })
  @IsString()
  @IsOptional()
  searchTerm?: string;

  @ApiPropertyOptional({ description: 'Return dropdown format', default: false })
  @IsBoolean()
  @IsOptional()
  @Type(() => Boolean)
  dropdown?: boolean;
}

export class DeleteFormUiSchemaDto {
  @ApiProperty({ description: 'Array of IDs to delete', type: [String] })
  @IsArray()
  @ArrayNotEmpty()
  @IsString({ each: true })
  ids: string[];
}