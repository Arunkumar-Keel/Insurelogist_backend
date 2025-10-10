import { ApiProperty } from "@nestjs/swagger";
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
  active?: boolean;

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
  active?: boolean;
}

export class ListGeneralCountryDto {
  @ApiProperty({ example: 1, description: "Page number", required: false })
  @IsOptional()
  @IsNumber()
  @Transform(({ value }) => parseInt(value))
  page?: number = 1;

  @ApiProperty({ example: 10, description: "Items per page", required: false })
  @IsOptional()
  @IsNumber()
  @Transform(({ value }) => parseInt(value))
  limit?: number = 10;

  @ApiProperty({ example: "USA", description: "Country name", required: false })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiProperty({ example: "US", description: "Country code", required: false })
  @IsOptional()
  @IsString()
  code?: string;

  @ApiProperty({ example: "United States", description: "Display name", required: false })
  @IsOptional()
  @IsString()
  displayName?: string;

  @ApiProperty({ example: true, description: "Active status", required: false })
  @IsOptional()
  @IsBoolean()
  @Transform(({ value }) => {
    if (value === 'true' || value === true || value === 1 || value === '1') return true;
    if (value === 'false' || value === false || value === 0 || value === '0') return false;
    return undefined;
  })
  active?: boolean;

  @ApiProperty({ 
    example: "createdAt", 
    description: "Field to sort by (e.g., createdAt, name, code)", 
    required: false 
  })
  @IsOptional()
  @IsString()
  @IsIn(["createdAt", "updatedAt", "name", "code", "displayName"])
  sortBy?: string = "createdAt";

  @ApiProperty({ 
    example: "desc", 
    description: "Sort order: asc for ascending, desc for descending", 
    required: false 
  })
  @IsOptional()
  @IsString()
  @IsIn(["asc", "desc"])
  sortOrder?: string = "desc";

  @ApiProperty({ example: "user123", description: "Created by user", required: false })
  @IsOptional()
  @IsString()
  createdBy?: string;

  @ApiProperty({ example: "user456", description: "Updated by user", required: false })
  @IsOptional()
  @IsString()
  updatedBy?: string;

 
}
export class DeleteCountriesDto {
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