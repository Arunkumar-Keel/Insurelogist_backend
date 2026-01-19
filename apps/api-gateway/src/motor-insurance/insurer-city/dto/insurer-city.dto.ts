import { ApiProperty, PartialType } from "@nestjs/swagger";
import { ArrayNotEmpty, IsArray, IsBoolean, IsNotEmpty, IsNumber, IsOptional, IsString, MaxLength } from "class-validator";
import { Transform, Type } from "class-transformer";

/**
 * DTO for creating InsurerCity
 */
export class CreateInsurerCityDto {
  @ApiProperty({ example: "uuid-insurer-id", description: "Global Insurer ID" })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  gInsurerId: string;

  @ApiProperty({ example: "uuid-city-id", description: "Global City ID (unique identifier for city)" })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  gCityId: string;

  @ApiProperty({ example: "CHN001", description: "Insurer City Code" })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  code: string;

  @ApiProperty({ example: "Chennai", description: "Name of the city" })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  name: string;

  @ApiProperty({ example: "uuid-district-id", description: "Insurer District ID this city belongs to" })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  iDistrictId: string;

  @ApiProperty({ example: true, description: "Whether the city is active", required: false })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiProperty({ example: "user-uuid", description: "User ID who created the record", required: false })
  @IsOptional()
  @IsString()
  createdBy?: string;
}

/**
 * DTO for updating InsurerCity
 */
export class UpdateInsurerCityDto {
  @ApiProperty({ example: "uuid-insurer-id", description: "Global Insurer ID", required: false })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  gInsurerId?: string;

  @ApiProperty({ example: "uuid-city-id", description: "Global City ID", required: false })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  gCityId?: string;

  @ApiProperty({ example: "CHN001", description: "Insurer City Code", required: false })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  code?: string;

  @ApiProperty({ example: "Chennai", description: "Name of the city", required: false })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  name?: string;

  @ApiProperty({ example: "uuid-district-id", description: "Insurer District ID", required: false })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  iDistrictId?: string;

  @ApiProperty({ example: true, description: "Whether the city is active", required: false })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiProperty({ example: "user-uuid", description: "User ID who updated the record", required: false })
  @IsOptional()
  @IsString()
  updatedBy?: string;
}

/**
 * DTO for deleting InsurerCity (bulk delete)
 */
export class DeleteCityDto {
  @ApiProperty({
    description: 'Array of City IDs to delete',
    example: ['uuid-1', 'uuid-2', 'uuid-3'],
    type: [String],
  })
  @IsArray()
  @ArrayNotEmpty()
  @IsString({ each: true })
  @IsNotEmpty({ each: true })
  ids: string[];
}

/**
 * DTO for listing InsurerCity with pagination
 */
export class ListInsurerCityDto {
   @ApiProperty({ example: 1, description: "Page number", required: false })
    @IsOptional()
    @Type(() => Number)
    @IsNumber()
    page?: number = 0;
  
    @ApiProperty({ example: 10, description: "Items per page", required: false })
    @IsOptional()
    @Type(() => Number)
    @IsNumber()
    limit?: number = 0;
    @ApiProperty({
      description: 'Filter by insurer ID',
      required: false,
    })
    @IsOptional()
    @IsString()
    gInsurerId?: string;
 @ApiProperty({
      description: 'Filter by district ID',
      required: false,
    })
    @IsOptional()
    @IsString()
    iDistrictId?: string;
    @ApiProperty({  description: 'Sort by field', required: false })
    @IsOptional()
    @IsString()
    sortBy?: string = "createdAt";
  
    @ApiProperty({  description: 'Sort order', required: false })
    @IsOptional()
    @IsString()
    sortOrder?: 'asc' | 'desc' = 'desc';
  
    @ApiProperty({  description: 'Search term', required: false })
    @IsOptional()
    @IsString()
    searchTerm?: string;
    @ApiProperty({description: 'Filter by active status', required: false })
    @IsOptional()
    @Transform(({ value }) => value === 'true' || value === true)
    isActive?: boolean;
   @ApiProperty({  description: "Dropdown flag",required: false})
      @IsOptional()
      @Transform(({ value }) => value === "true" || value === true)
      @IsBoolean()
      dropdown?: boolean;
}
