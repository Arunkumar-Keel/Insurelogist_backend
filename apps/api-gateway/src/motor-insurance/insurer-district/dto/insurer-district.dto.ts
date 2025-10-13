import { ApiProperty, PartialType } from "@nestjs/swagger";
import { Transform, Type } from "class-transformer";
import { ArrayNotEmpty, IsArray, IsBoolean, IsInt, IsNotEmpty, IsOptional, IsString } from "class-validator";

export class CreateInsurerDistrictDto {
  @ApiProperty({
    example: 'STATE001',
    description: 'IPL District ID',
  })
  @IsString()
  iplDistrictId: string;
   @ApiProperty({
    example: 'STATE001',
    description: 'IPL Insurer ID',
  })
  @IsString()
  iplInsurerId: string;

  @ApiProperty({
    example: 'uuid-here',
    description: 'State UUID this district belongs to',
  })
  @IsString()
  stateId: string;

  @ApiProperty({
    example: 'INS_ST_001',
    description: 'Insurer State ID',
  })
  @IsString()
  insurerStateId: string;

  @ApiProperty({
    example: 'INS_DIST_001',
    description: 'Insurer District ID',
  })
  @IsString()
  insurerDistrictId: string;

  @ApiProperty({
    example: 'Mumbai',
    description: 'Name of the district',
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

export class UpdateInsurerDistrictDto extends PartialType(CreateInsurerDistrictDto) {}

// For pagination and listing
export class PaginationDto {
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