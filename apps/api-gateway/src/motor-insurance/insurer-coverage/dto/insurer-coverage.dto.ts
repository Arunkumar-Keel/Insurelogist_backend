import { ApiProperty, ApiPropertyOptional, PartialType } from "@nestjs/swagger";
import { Transform, Type } from "class-transformer";
import {
  IsBoolean,
  IsOptional,
  IsString,
  MaxLength,
  IsInt,
  Min,
  IsUUID,
  IsArray,
  ArrayNotEmpty,
  IsNotEmpty,
  IsNumber,
  IsIn,
} from "class-validator";

export class CreateInsurerCoverageDto {
  @ApiProperty({ example: "uuid-of-insurer", description: "Insurer Global ID (g_insurer_id)" })
  @IsString()
  @IsNotEmpty()
  gInsurerId: string;

  @ApiProperty({ example: "uuid-of-coverage", description: "Coverage Global ID (g_coverage_id)" })
  @IsString()
  @IsNotEmpty()
  gCoverageId: string;

  @ApiProperty({ example: "uuid-of-coverage-type", description: "Coverage Type Global ID (g_coverage_type_id)" })
  @IsString()
  @IsNotEmpty()
  gCoverageTypeId: string;

  @ApiProperty({ example: "Fire & Theft Protection", description: "Coverage name" })
  @IsString()
  @MaxLength(255)
  name: string;

  @ApiProperty({ example: "COV12345", description: "Insurer-specific coverage code" })
  @IsString()
  @MaxLength(100)
  code: string;

  @ApiPropertyOptional({ example: true, description: "Whether the coverage is active" })
  @IsOptional()
  @Transform(({ value }) => value === "true" || value === true)
  @IsBoolean()
  isActive?: boolean = true;

  @ApiPropertyOptional({ example: false, description: "Whether the coverage is deleted" })
  @IsOptional()
  @IsBoolean()
  isDeleted?: boolean = false;

  @ApiPropertyOptional({ example: "uuid-of-user", description: "User ID who created the record" })
  @IsOptional()
  @IsString()
  createdBy?: string;
}

export class UpdateInsurerCoverageDto extends PartialType(CreateInsurerCoverageDto) {}


export class ListInsurerCoverageDto {
  @ApiPropertyOptional({ example: 1, description: "Page number for pagination" })
  @IsOptional()
  @IsNumber()
  page?: number = 0;

  @ApiPropertyOptional({ example: 10, description: "Number of items per page" })
  @IsOptional()
  @IsNumber()
  limit?: number = 0;

  @ApiPropertyOptional({ example: "createdAt", description: "Field to sort by" })
  @IsOptional()
  @IsString()
  sortBy?: string = "createdAt";

  @ApiPropertyOptional({ example: "asc", description: "Sort order (asc or desc)" })
  @IsOptional()
  @IsIn(["asc", "desc"])
  sortOrder?: "asc" | "desc" = "desc";

  @ApiPropertyOptional({ example: "fire", description: "Search term for filtering coverages" })
  @IsOptional()
  @IsString()
  searchTerm?: string;

  @ApiPropertyOptional({ example: true, description: "If true, only active coverages will be listed" })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({ example: false, description: "If true, deleted records will be included" })
  @IsOptional()
  @IsBoolean()
  isDeleted?: boolean;

  @ApiPropertyOptional({ example: "uuid-of-insurer", description: "Filter by Insurer ID" })
  @IsOptional()
  @IsUUID()
  gInsurerId?: string;

  @ApiPropertyOptional({ example: "uuid-of-coverage-type", description: "Filter by Coverage Type ID" })
  @IsOptional()
  @IsUUID()
  gCoverageTypeId?: string;

  @ApiPropertyOptional({ example: false, description: "If true, return for dropdown use (id, name only)" })
  @IsOptional()
  @IsBoolean()
  dropdown?: boolean;
}

export class DeleteInsurerCoverageDto {
  @ApiProperty({
    description: "Array of coverage IDs to delete",
    example: ["uuid-1", "uuid-2", "uuid-3"],
    type: [String],
  })
  @IsArray()
  @ArrayNotEmpty()
  @IsString({ each: true })
  @IsNotEmpty({ each: true })
  ids: string[];
}

export class SearchGeneralCoverageDto {
  @ApiProperty({ example: "Ins", description: "Search term for coverage name" })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiProperty({ example: 1, description: "Page number" })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiProperty({ example: 10, description: "Items per page" })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  limit?: number = 10;
}
