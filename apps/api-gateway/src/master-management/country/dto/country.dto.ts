import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { Transform, Type } from "class-transformer";
import { IsBoolean, IsInt, IsIn, IsNotEmpty, IsNumber, IsOptional, IsString, Min } from "class-validator";

export class CreateGeneralCountryDto {
  @ApiProperty({
    example: 'India',
    description: 'Name of the country',
  })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiPropertyOptional({
    example: 'IN',
    description: 'Country code (e.g., IN, US, UK)',
  })
  @IsOptional()
  @IsString()
  code?: string;

  @ApiPropertyOptional({ 
    type: 'string', 
    format: 'binary', 
    description: 'Country flag/logo' 
  })
  @IsOptional()
  logo?: string;

  @ApiPropertyOptional({
    example: true,
    description: 'Whether the country is active',
    default: true,
  })
  @IsOptional()
  @IsBoolean()
  @Transform(({ value }) => {
    if (value === 'true') return true;
    if (value === 'false') return false;
    return value;
  })
  isActive?: boolean;
}

export class UpdateGeneralCountryDto {
  @ApiPropertyOptional({
    example: 'India',
    description: 'Updated name of the country',
  })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional({
    example: 'IN',
    description: 'Updated country code',
  })
  @IsOptional()
  @IsString()
  code?: string;

  @ApiPropertyOptional({ 
    type: 'string', 
    format: 'binary', 
    description: 'Country flag/logo' 
  })
  @IsOptional()
  logo?: string;

  @ApiPropertyOptional({
    example: true,
    description: 'Whether the country is active',
  })
  @IsOptional()
  @IsBoolean()
  @Transform(({ value }) => {
    if (value === 'true') return true;
    if (value === 'false') return false;
    return value;
  })
  isActive?: boolean;
}

export class ListGeneralCountryDto {
  @ApiPropertyOptional({ example: 1, description: "Page number" })
  @IsOptional()
  @Transform(({ value }) => Number(value))
  @IsNumber()
  page?: number = 0;

  @ApiPropertyOptional({ example: 10, description: "Items per page" })
  @IsOptional()
  @Transform(({ value }) => Number(value))
  @IsNumber()
  limit?: number = 0;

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

export class SearchGeneralCountryDto {
  @ApiPropertyOptional({ example: 'Ins', description: 'Search term for country name' })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({ example: 1, description: 'Page number' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({ example: 10, description: 'Items per page' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  limit?: number = 10;
}

export interface CountryValue {
  id: string;
  name: string;
  code?: string;
  displayName?: string;
  logo?: string;
  isActive?: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}