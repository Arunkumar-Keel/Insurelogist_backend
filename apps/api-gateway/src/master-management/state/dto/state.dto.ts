import { ApiProperty, ApiPropertyOptional, PartialType } from "@nestjs/swagger";
import { Transform, Type } from "class-transformer";
import { ArrayNotEmpty, IsArray, IsBoolean, IsIn, IsInt, IsNotEmpty, IsOptional, IsString, Min } from "class-validator";

// Create DTO
export class CreateGeneralStateDto {
  @ApiProperty({
    example: 'country-uuid',
    description: 'Country UUID this state belongs to',
  })
  @IsString()
  countryId: string;


  @ApiProperty({
    example: 'Maharashtra',
    description: 'Name of the state',
  })
  @IsString()
  name: string;

  @ApiProperty({
    example: 'MH',
    description: 'State code (optional)',
    required: false,
  })
  @IsOptional()
  @IsString()
  code?: string;

 
  @ApiProperty({
    example: true,
    description: 'Whether the state is active',
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  active?: boolean;
}

// Update DTO extends Create DTO with PartialType
export class UpdateGeneralStateDto extends PartialType(CreateGeneralStateDto) {}

// List DTO for filtering/pagination
export class ListGeneralStateDto {
  @ApiPropertyOptional({ example: 1, description: 'Page number for pagination' })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'page must be an integer number' })
  page?: number=0;

  @ApiPropertyOptional({ example: 10, description: 'Number of items per page' })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'limit must be an integer number' })
  limit?: number=0;

  @ApiPropertyOptional({ example: 'country-id', description: 'Filter states by Country ID' })
  @IsOptional()
  @IsString()
  countryId?: string;

  @ApiPropertyOptional({ example: true, description: 'Filter by active status' })
  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  @IsBoolean()
  active?: boolean;

  @ApiPropertyOptional({ example: 'search text', description: 'Search term' })
  @IsOptional()
  @IsString()
  searchTerm?: string;

  @ApiPropertyOptional({ example: 'createdAt', description: 'Sort by field' })
  @IsOptional()
  @IsString()
  sortBy?: string = 'createdAt';

  @ApiPropertyOptional({ example: 'desc', description: 'Sort order' })
  @IsOptional()
  @IsIn(['asc', 'desc'])
  sortOrder?: 'asc' | 'desc' = 'desc';

  @ApiPropertyOptional({ example: false, description: 'Dropdown flag' })
  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  @IsBoolean()
  dropdown?: boolean;
}

// Search DTOs
export class SearchGeneralStateDto {
  @ApiProperty({ example: 'Mah', description: 'Search term for state name' })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiProperty({ example: 1, description: 'Page number' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiProperty({ example: 10, description: 'Items per page' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  limit?: number = 10;
}

export class SearchStateDto extends SearchGeneralStateDto {}
export class DeleteStateDto {
  @ApiProperty({
    description: 'Array of country IDs to delete',
    example: ['uuid-1', 'uuid-2', 'uuid-3'],
    type: [String],
  })
  @IsArray()
  @ArrayNotEmpty()
  @IsString({ each: true })
  @IsNotEmpty({ each: true })
  ids: string[];
}
