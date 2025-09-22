import { ApiProperty, PartialType } from "@nestjs/swagger";
import { Type } from "class-transformer";
import { IsBoolean, IsInt, IsOptional, IsString, Min } from "class-validator";

// Create DTO
export class CreateGeneralStateDto {
  @ApiProperty({
    example: 'IN0001',
    description: 'Country UUID this state belongs to',
  })
  @IsString()
  countryId: string;

  @ApiProperty({
    example: 'IPLST0001',
    description: 'IPL Country ID',
  })
  @IsString()
  iplCountryId: string;

  @ApiProperty({
    example: 'IPLST0001',
    description: 'IPL State ID',
  })
  @IsString()
  iplStateId: string;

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
    example: 'Maharashtra',
    description: 'Display name (optional)',
    required: false,
  })
  @IsOptional()
  @IsString()
  displayName?: string;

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
  @ApiProperty({ example: 1, description: 'Page number', required: false })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiProperty({ example: 10, description: 'Items per page', required: false })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  limit?: number = 10;

  @ApiProperty({ example: 'Maharashtra', description: 'Filter by state name', required: false })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiProperty({ example: 'MH', description: 'Filter by state code', required: false })
  @IsOptional()
  @IsString()
  code?: string;

  @ApiProperty({ example: true, description: 'Filter by active status', required: false })
  @IsOptional()
  @IsBoolean()
  active?: boolean;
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
