// src/shared/dtos/pagination.dto.ts
import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsInt, Min, IsString, IsIn, IsBoolean } from 'class-validator';
import { Transform, Type } from 'class-transformer';

/**
 * Reusable pagination + sorting + search DTO
 * Extend this in module-specific DTOs to add extra filters.
 */
export class PaginationDto {
  @ApiPropertyOptional({ example: 1, description: 'Page number for pagination' })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'page must be an integer number' })
  @Min(1, { message: 'page must not be less than 1' })
  page?: number;

  @ApiPropertyOptional({ example: 10, description: 'Number of items per page' })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'limit must be an integer number' })
  @Min(1, { message: 'limit must not be less than 1' })
  limit?: number;

  @ApiPropertyOptional({
    example: 'createdAt',
    description: 'Field to sort results by (e.g., name, createdAt)',
  })
  @IsOptional()
  @IsString()
  sortBy?: string;

  @ApiPropertyOptional({
    example: 'asc',
    description: 'Sort order: asc or desc',
    enum: ['asc', 'desc'],
  })
  @IsOptional()
  @IsIn(['asc', 'desc'])
  sortOrder?: 'asc' | 'desc';

  @ApiPropertyOptional({
    example: 'Bajaj',
    description: 'Search term to filter records',
  })
  @IsOptional()
  @IsString()
  searchTerm?: string;

  
  @ApiPropertyOptional({
    example: false,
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

  @ApiPropertyOptional({ example: true, description: 'Filter by active status' })
  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  @IsBoolean()
  active?: boolean;

  @ApiPropertyOptional({ example: 'admin', description: 'Filter by createdBy' })
  @IsOptional()
  @IsString()
  createdBy?: string;

  @ApiPropertyOptional({ example: 'user1', description: 'Filter by updatedBy' })
  @IsOptional()
  @IsString()
  updatedBy?: string;

  @ApiPropertyOptional({ example: false, description: 'Filter by deleted status' })
  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  @IsBoolean()
  deleted?: boolean;
}
