import { ApiProperty, PartialType } from "@nestjs/swagger";
import { Transform, Type } from "class-transformer";
import { ArrayNotEmpty, IsArray, IsBoolean, IsNotEmpty, IsNumber, IsOptional, IsString } from "class-validator";

/**
 * DTO for creating InsurerCity
 */
export class CreateInsurerCityDto {
  @ApiProperty({ example: "INS001", description: "IPL Insurer ID " })
  @IsString()
  @IsNotEmpty()
  iplInsurerId: string;

  @ApiProperty({ example: "C0001", description: "IPL City ID (unique identifier for city)" })
  @IsString()
  @IsNotEmpty()
  iplCityId: string;

  @ApiProperty({ example: "ICD0001", description: "Insurer District ID this city belongs to" })
  @IsString()
  @IsNotEmpty()
  insurerDistrictId: string;

  @ApiProperty({ example: "D0001", description: "District ID (reference to district table)" })
  @IsString()
  @IsNotEmpty()
  districtId: string;

  @ApiProperty({ example: "IC0001", description: "Insurer City ID (system-generated)" })
  @IsString()
  @IsOptional()
  insurerCityId?: string;

  @ApiProperty({ example: "Chennai", description: "Name of the city" })
  @IsString()
  @IsNotEmpty()
  name: string;

  
}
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
 * DTO for updating InsurerCity
 */
export class UpdateInsurerCityDto extends PartialType(CreateInsurerCityDto) {}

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
      example: 'uuid-or-id-of-country',
      description: 'Filter by Country ID',
      required: false,
    })
    @IsOptional()
    @IsString()
    countryId?: string;
  
    @ApiProperty({
      example: 'uuid-or-id-of-state',
      description: 'Filter by State ID',
      required: false,
    })
    @IsOptional()
    @IsString()
    stateId?: string;
  
    @ApiProperty({
      example: 'uuid-or-id-of-district',
      description: 'Filter by District ID',
      required: false,
    })
    @IsOptional()
    @IsString()
    districtId?: string;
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
    @ApiProperty({ example: true, description: 'Filter by active status', required: false })
    @IsOptional()
    @Transform(({ value }) => value === 'true' || value === true)
    active?: boolean;
   @ApiProperty({ example: false, description: "Dropdown flag",required: false})
      @IsOptional()
      @Transform(({ value }) => value === "true" || value === true)
      @IsBoolean()
      dropdown?: boolean;
}
