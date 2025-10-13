import { ApiProperty } from "@nestjs/swagger";
import { Transform, Type } from "class-transformer";
import { ArrayNotEmpty, IsArray, IsBoolean, IsInt, IsNotEmpty, IsOptional, IsString, Min } from "class-validator";

export class CreateGeneralDistrictDto {
 

  @ApiProperty({
    example: 'uuid-state-id',
    description: 'State ID (UUID)',
  })
  @IsString()
  stateId: string;

  @ApiProperty({
    example: 'Chennai',
    description: 'Name of the District',
  })
  @IsString()
  name: string;

  
  
  @ApiProperty({
    example: true,
    description: 'Whether the district is active',
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  active?: boolean;

}

export class UpdateGeneralDistrictDto {
 

 

  @ApiProperty({
    example: 'uuid-state-id',
    description: 'Updated State ID',
    required: false,
  })
  @IsOptional()
  @IsString()
  stateId?: string;

  @ApiProperty({
    example: 'Chennai Updated',
    description: 'Updated name of the District',
    required: false,
  })
  @IsOptional()
  @IsString()
  name?: string;

 
 
  @ApiProperty({
    example: true,
    description: 'Whether the District is active',
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  active?: boolean;

  @ApiProperty({
    example: false,
    description: 'Whether the District is deleted',
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  deleted?: boolean;

  @ApiProperty({
    example: 'user-uuid',
    description: 'ID of the user who updated this record',
    required: false,
  })
  @IsOptional()
  @IsString()
  updatedBy?: string;
}

export class ListGeneralDistrictDto {
  @ApiProperty({ example: 1, description: "Page number", required: false })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  page?: number = 0;

  @ApiProperty({ example: 10, description: "Items per page", required: false })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  limit?: number = 0;

  @ApiProperty({ example: 'createdAt', description: 'Sort by field', required: false })
  @IsOptional()
  @IsString()
  sortBy?: string = "createdAt";

  @ApiProperty({ example: 'desc', description: 'Sort order', required: false })
  @IsOptional()
  @IsString()
  sortOrder?: 'asc' | 'desc' = 'desc';

  @ApiProperty({ example: 'search text', description: 'Search term', required: false })
  @IsOptional()
  @IsString()
  searchTerm?: string;

  @ApiProperty({
    example: 'uuid-of-country',
    description: 'Filter by Country ID',
    required: false,
  })
  @IsOptional()
  @IsString()
  countryId?: string;

  @ApiProperty({
    example: 'uuid-of-state',
    description: 'Filter by State ID',
    required: false,
  })
  @IsOptional()
  @IsString()
  stateId?: string;

  @ApiProperty({ example: true, description: 'Filter by active status', required: false })
  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  active?: boolean;

 

  @ApiProperty({ example: false, description: 'Dropdown mode', required: false })
  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  
  dropdown?: boolean;
}

export class SearchGeneralDistrictDto {
  @ApiProperty({ example: 'Chen', description: 'Search term for district name' })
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

  @ApiProperty({ example: "uuid-state-id", description: "Filter by state ID", required: false })
  @IsOptional()
  @IsString()
  stateId?: string;
}

export class SearchDistrictDto {
  @ApiProperty({ example: 'Chen', description: 'Search term for district name' })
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

  @ApiProperty({ example: "uuid-state-id", description: "Filter by state ID", required: false })
  @IsOptional()
  @IsString()
  stateId?: string;
}


export class DeleteDistrictDto {
  @ApiProperty({
    description: 'Array of District IDs to delete',
    example: ['uuid-1', 'uuid-2', 'uuid-3'],
    type: [String],
  })
  @IsArray()
  @ArrayNotEmpty()
  @IsString({ each: true })
  @IsNotEmpty({ each: true })
  ids: string[];
}