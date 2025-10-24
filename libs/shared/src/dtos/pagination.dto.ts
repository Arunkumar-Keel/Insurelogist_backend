import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsInt, Min, IsString, IsIn, IsBoolean, IsArray, ArrayNotEmpty, IsNotEmpty } from 'class-validator';
import { Transform, Type } from 'class-transformer';

export class PaginationDto {
  @ApiPropertyOptional({  description: 'Page number for pagination' })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'page must be an integer number' })
  @Min(1, { message: 'page must not be less than 1' })
  page?: number;

  @ApiPropertyOptional({  description: 'Number of items per page' })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'limit must be an integer number' })
  @Min(1, { message: 'limit must not be less than 1' })
  limit?: number;

  @ApiPropertyOptional({
    description: 'Field to sort results by (e.g., name, createdAt)',
  })
  @IsOptional()
  @IsString()
  sortBy?: string;

  @ApiPropertyOptional({
    description: 'Sort order: asc or desc',
    enum: ['asc', 'desc'],
  })
  @IsOptional()
  @IsIn(['asc', 'desc'])
  sortOrder?: 'asc' | 'desc';

  @ApiPropertyOptional({
    description: 'Search term to filter records',
  })
  @IsOptional()
  @IsString()
  searchTerm?: string;

  
  @ApiPropertyOptional({
    description: 'If true, fetch dropdown-compatible minimal data',
    default: false,
  })
  @IsOptional()
  @Transform(({ value }) => {
    if (value === undefined || value === null) return false;
    if (typeof value === 'boolean') return value;
    if (['true', '1', 1].includes(value)) return true;
    if (['false', '0', 0].includes(value)) return false;
    return false;
  })
  @IsBoolean()
  dropdown?: boolean;

  @ApiPropertyOptional({  description: 'Filter by active status' })
  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({ description: 'Filter by createdBy' })
  @IsOptional()
  @IsString()
  createdBy?: string;

  @ApiPropertyOptional({ description: 'Filter by updatedBy' })
  @IsOptional()
  @IsString()
  updatedBy?: string;

  @ApiPropertyOptional({ description: 'Filter by deleted status' })
  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  @IsBoolean()
  deleted?: boolean;
}

export class DeleteDto {
  @ApiProperty({
    description: 'Array of  IDs to delete',
    example: ['uuid-1', 'uuid-2', 'uuid-3'],
    type: [String],
  })
  @IsArray()
  @ArrayNotEmpty()
  @IsString({ each: true })
  @IsNotEmpty({ each: true })
  ids: string[];
}