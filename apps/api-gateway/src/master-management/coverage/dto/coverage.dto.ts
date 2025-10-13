import { ApiProperty, PartialType } from "@nestjs/swagger";
import { Transform, Type } from "class-transformer";
import { IsBoolean, IsOptional, IsString, MaxLength, IsInt, Min, IsUUID, IsArray, ArrayNotEmpty, IsNotEmpty } from "class-validator";

export class CreateGeneralCoveragesDto {
  @ApiProperty({ example: 'Accidental Damage', description: 'Name of the coverage' })
  @IsString()
  @MaxLength(255)
  name: string;

  @ApiProperty({ example: 'Covers accidental damage expenses', description: 'Description of the coverage' })
  @IsString()
  description: string;

  @ApiProperty({ example: 'uuid-of-coverage-type', description: 'Coverage type ID' })
  @IsUUID()
  coverageTypeId: string;


  @ApiProperty({ example: true, description: 'Whether this coverage is auto applied' })
  @IsBoolean()
  autoApply: boolean;

  @ApiProperty({ example: false, description: 'Whether this coverage is mandatory' })
  @IsBoolean()
  mandatory: boolean;

  @ApiProperty({ example: true, description: 'Whether the coverage is active', required: false })
  @IsOptional()
  @IsBoolean()
  active?: boolean;

  @ApiProperty({ example: 'uuid-of-product', description: 'Product ID to map this coverage' })
  @IsUUID()
  productId: string;

  @ApiProperty({ example: 'uuid-of-policy-type', description: 'Policy type ID for mapping' })
  @IsUUID()
  policyTypeId: string;



}

export class UpdateCoveragedto extends PartialType(CreateGeneralCoveragesDto) { }


export class ListGeneralCoveragesDto {
  @ApiProperty({ example: 1, description: "Page number", required: false })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  page: number = 0;

  @ApiProperty({ example: 10, description: "Items per page", required: false })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  limit: number = 0;

  @ApiProperty({ example: "HDFC Bank Finance", description: "Filter by coverage name", required: false })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiProperty({ example: 'uuid-of-product', description: 'Product ID to map this coverage', required: false })
  @IsOptional()
  @IsUUID()
  productId: string;

  @ApiProperty({ example: 'uuid-of-policy-type', description: 'Policy type ID for mapping', required: false })
  @IsOptional()
  @IsUUID()
  policyTypeId: string;
  @ApiProperty({ example: 'uuid-of-category', description: 'category ID for mapping', required: false })
  @IsOptional()
  @IsUUID()
  CategoryId: string;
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
  @ApiProperty({ example: false, description: 'Dropdown flag', required: false })
  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  @IsBoolean()
  dropdown?: boolean;
}

export class DeleteCoverageDto {
  @ApiProperty({
    description: 'Array of coverage IDs to delete',
    example: ['uuid-1', 'uuid-2', 'uuid-3'],
    type: [String],
  })
  @IsArray()
  @ArrayNotEmpty()
  @IsString({ each: true })
  @IsNotEmpty({ each: true })
  ids: string[];
}



export class SearchGeneralCoverageDto {
  @ApiProperty({ example: 'Ins', description: 'Search term for coverages name' })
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