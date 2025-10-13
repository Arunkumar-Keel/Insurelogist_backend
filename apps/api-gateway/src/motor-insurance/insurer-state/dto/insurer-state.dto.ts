import { ApiProperty, PartialType } from "@nestjs/swagger";
import { Transform, Type } from "class-transformer";
import { ArrayNotEmpty, IsArray, IsBoolean, IsIn, IsInt, IsNotEmpty, IsOptional, IsString } from "class-validator";

// Create DTO
export class CreateInsurerStateDto {
  @ApiProperty({ example: "IPLCTR001" })
  @IsString()
  iplInsurerId: string;
  @ApiProperty({
    example: 'uuid-here',
    description: 'Country UUID this state belongs to',
  })
  @IsString()
  countryId: string;

  @ApiProperty({
    example: 'STATE001',
    description: 'IPL State ID',
  })
  @IsString()
  iplStateId: string;

  @ApiProperty({
    example: 'INS_ST_001',
    description: 'Insurer State ID',
  })
  @IsString()
  insurerStateId: string;

  @ApiProperty({
    example: 'INS_CN_001',
    description: 'Insurer Country ID',
  })
  @IsString()
  insurerCountryId: string;

  @ApiProperty({
    example: 'Maharashtra',
    description: 'Name of the state',
  })
  @IsString()
  name: string;

  @ApiProperty({
    example: 'MH',
    description: 'State code',
  })
  @IsString()
  code: string;

  @ApiProperty({
    example: true,
    description: 'Whether the state is active',
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  active?: boolean;



}

// Update DTO
export class UpdateInsurerStateDto extends PartialType(CreateInsurerStateDto) {
  @ApiProperty({
    example: 'user456',
    description: 'User who updated the record',
    required: false,
  })
  @IsOptional()
  @IsString()
  updatedBy?: string;
}

// Pagination DTO 
export class PaginationDto {
  @ApiProperty({
    example: 1,
    description: 'Page number',
    required: false,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'page must be an integer number', })
  page?: number=0;
  @ApiProperty({ example: 'country-id', description: 'Filter states by Country ID',required: false, })
  @IsOptional()
  @IsString()
  countryId?: string;
  @ApiProperty({
    example: 10,
    description: 'Number of items per page',
    required: false,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'limit must be an integer number' })
  limit?: number=0;
  @ApiProperty({ example: true, description: 'Filter by active status',required: false, })
    @IsOptional()
    @Transform(({ value }) => value === 'true' || value === true)
    @IsBoolean()
    active?: boolean;
  
    @ApiProperty({ example: 'search text', description: 'Search term',required: false, })
    @IsOptional()
    @IsString()
    searchTerm?: string;
  
    @ApiProperty({ example: 'createdAt', description: 'Sort by field',required: false, })
    @IsOptional()
    @IsString()
    sortBy?: string = 'createdAt';
  
    @ApiProperty({ example: 'desc', description: 'Sort order',required: false, })
    @IsOptional()
    @IsIn(['asc', 'desc'])
    sortOrder?: 'asc' | 'desc' = 'desc';
  
    @ApiProperty({ example: false, description: 'Dropdown flag',required: false, })
    @IsOptional()
    @Transform(({ value }) => value === 'true' || value === true)
    @IsBoolean()
    dropdown?: boolean;
  
}

export class DeleteInsurerStateDto {
  @ApiProperty({
    description: 'Array of insurer state IDs to delete',
    example: ['uuid-1', 'uuid-2', 'uuid-3'],
    type: [String],
  })
  @IsArray()
  @ArrayNotEmpty()
  @IsString({ each: true })
  @IsNotEmpty({ each: true })
  ids: string[];
}