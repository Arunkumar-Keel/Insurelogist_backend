import { ApiProperty, ApiPropertyOptional, PartialType } from "@nestjs/swagger";
import { Transform } from "class-transformer";
import {
  ArrayNotEmpty,
  IsArray,
  IsBoolean,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  IsNumber,
  IsIn,
} from "class-validator";

export class CreateInsurerCountryDto {
  @ApiProperty({ example: "4737726e-eb5e-4a04-94e3-ee2b439ae270", description: "Insurer global ID (foreign key)" })
  @IsString()
  @IsNotEmpty()
  gInsurerId: string;

  @ApiProperty({ example : '4737726e-eb5e-4a04-94e3-ee2b439ae270', description: "Country global ID (foreign key)" })
  @IsString()
  @IsNotEmpty()
  gCountryId: string;

  @ApiProperty({example : '4737726e-eb5e-4a04-94e3-ee2b439ae270',  description: "Insurer-specific country code" })
  @IsString()
  @MaxLength(50)
  code: string;

  @ApiProperty({ example: 'India', description: 'Country name' })
  @IsString()
  @MaxLength(100)
  name: string;

  @ApiProperty({ example: "IN", description: "Country code (e.g., ISO code)" })
  @IsString()
  @MaxLength(10)
  countryCode: string;

  @ApiPropertyOptional({ example: true, description: "Whether the country is active" })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({ example: false, description: "Whether the country is deleted" })
  @IsOptional()
  @IsBoolean()
  isDeleted?: boolean;

  @ApiPropertyOptional({ example: "admin-user-id", description: "Created by user ID" })
  @IsOptional()
  @IsString()
  createdBy?: string;
}

export class UpdateInsurerCountryDto extends PartialType(CreateInsurerCountryDto) {}

// ----------------------------
// Pagination & Filters
// ----------------------------
export class PaginationDto {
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

  @ApiPropertyOptional({ example: true, description: "Filter by active status" })
  @IsOptional()
  @Transform(({ value }) => {
    if (value === "true" || value === true) return true;
    if (value === "false" || value === false) return false;
    return undefined;
  })
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({  description: "Sort order (asc, desc)"  })
  @IsOptional()
  @IsIn(["asc", "desc"])
  sortOrder?: "asc" | "desc";

  @ApiPropertyOptional({ description: "Search term" })
  @IsOptional()
  @IsString()
  searchTerm?: string;

  @ApiPropertyOptional({description: "Sort by field (ex: createdAt)" })
  @IsOptional()
  @IsString()
  sortBy?: string;

  @ApiPropertyOptional({  description: "Dropdown flag" })
  @IsOptional()
  @Transform(({ value }) => value === "true" || value === true)
  @IsBoolean()
  dropdown?: boolean;
}

// ----------------------------
// Delete DTO
// ----------------------------
export class DeleteCountriesDto {
  @ApiProperty({
    description: "Array of insurer country IDs to delete",
    example: ["uuid-1", "uuid-2", "uuid-3"],
    type: [String],
  })
  @IsArray()
  @ArrayNotEmpty()
  @IsString({ each: true })
  @IsNotEmpty({ each: true })
  ids: string[];
}
