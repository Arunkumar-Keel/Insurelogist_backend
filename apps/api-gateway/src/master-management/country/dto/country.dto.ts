import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { Transform, Type } from "class-transformer";
import { ArrayNotEmpty, IsArray, IsBoolean, IsIn, IsInt, IsNotEmpty, IsNumber, IsOptional, IsString, Min } from "class-validator";

export class CreateGeneralCountryDto {
 
  @ApiProperty({
    example: 'India',
    description: 'Name of the country',
  })
  @IsString()
  name: string;

  @ApiProperty({
    example: 'IN',
    description: 'Country code (e.g., IN, US, UK)',
    required: false,
  })
  @IsOptional()
  @IsString()
  code?: string;
 
  @ApiProperty({
    example: true,
    description: 'Whether the country is active',
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

}

export class UpdateGeneralCountryDto {
  @ApiProperty({
    example: 'IN0001',
    description: 'Unique ID of the country to update',
  })


  @ApiProperty({
    example: 'India',
    description: 'Updated name of the country',
    required: false,
  })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiProperty({
    example: 'IN',
    description: 'Updated country code',
    required: false,
  })
  @IsOptional()
  @IsString()
  code?: string;

  
  
  @ApiProperty({
    example: true,
    description: 'Whether the country is active',
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class ListGeneralCountryDto {
  @ApiPropertyOptional({ example: 1, description: "Page number" })
  @IsOptional()
  @Transform(({ value }) => Number(value))
  @IsNumber()
  page?: number=0 ;

  @ApiPropertyOptional({ example: 10, description: "Items per page" })
  @IsOptional()
  @Transform(({ value }) => Number(value))
  @IsNumber()
  limit?: number=0 ;

  

   @ApiPropertyOptional({ example: true, description: 'Filter by active status' })
  @IsOptional()
  @Transform(({ value }) => {
    if (value === 'true' || value === true) return true;
    if (value === 'false' || value === false) return false;
    return undefined;
  })
  @IsBoolean()
  isActive?: boolean;
  @ApiPropertyOptional({ example: "asc", description: "Sort order" })
  @IsOptional()
  @IsIn(["asc", "desc"])
  sortOrder?: "asc" | "desc";

  @ApiPropertyOptional({ example: "search text", description: "Search term" })
  @IsOptional()
  @IsString()
  searchTerm?: string;

  @ApiPropertyOptional({ example: "createdAt", description: "Sort by" })
  @IsOptional()
  @IsString()
  sortBy?: string;

  @ApiPropertyOptional({ example: false, description: "Dropdown flag" })
  @IsOptional()
  @Transform(({ value }) => value === "true" || value === true)
  @IsBoolean()
  dropdown?: boolean;
}
export class DeleteCountryDto {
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

export class SearchGeneralCountryDto {
  @ApiProperty({ example: 'Ins', description: 'Search term for category name' })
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