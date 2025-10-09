import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsInt, Min, IsString, IsIn, IsBoolean } from 'class-validator';
import { Transform, Type } from 'class-transformer';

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

  // Sort by a field (e.g., name, createdAt)
  @ApiPropertyOptional({
    example: 'createdAt',
    description: 'Field to sort results by (e.g., name, createdAt)',
  })
  @IsOptional()
  @IsString({ message: 'sortBy must be a string' })
  sortBy?: string;

  //Sort order (asc or desc)
  @ApiPropertyOptional({
    example: 'asc',
    description: 'Sort order: asc or desc',
    enum: ['asc', 'desc'],
  })
  @IsOptional()
  @IsIn(['asc', 'desc'], { message: 'sortOrder must be either asc or desc' })
  sortOrder?: 'asc' | 'desc';

  //Search term for filtering by keyword
  @ApiPropertyOptional({
    example: 'Bajaj',
    description: 'Search term to filter records',
  })
  @IsOptional()
  @IsString({ message: 'searchTerm must be a string' })
  searchTerm?: string;

  // Filter as JSON string or key=value style (depends on your service logic)
  @ApiPropertyOptional({
    example: '{"companyType": "Life Insurance"}',
    description: 'Filter records based on key-value pairs (JSON string)',
  })
  @IsOptional()
  @IsString({ message: 'filter must be a stringified JSON object' })
  filter?: string;

  @ApiPropertyOptional({ example: true, description: 'Whether active', default: true })
@IsOptional()
@IsBoolean()
@Transform(({ value }) => {
  if (typeof value === 'boolean') return value;
  if (value === 'true' || value === '1') return true;
  if (value === 'false' || value === '0') return false;
  return undefined;
})

  active?: boolean;
  // Dropdown flag for special business logic
@ApiPropertyOptional({ 
  example: false, 
  description: 'If true, will fetch dropdown-compatible minimal data',
  default: false
})
@IsOptional()
@Transform(({ value }) => {
  if (value === undefined || value === null) return false; // default to false
  if (typeof value === 'boolean') return value;
  if (value === 'true' || value === '1' || value === 1) return true;
  if (value === 'false' || value === '0' || value === 0) return false;
  return false; // fallback default
})
@IsBoolean({ message: 'dropdown must be a boolean value' })
dropdown?: boolean;


}
