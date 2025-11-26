import { PaginationDto } from "@app/shared/dtos/pagination.dto";
import { ApiProperty, ApiPropertyOptional, PartialType } from "@nestjs/swagger";
import { IsString, IsBoolean, IsOptional, IsArray, ArrayNotEmpty, Matches } from "class-validator";

// ---------------------------- CREATE ----------------------------

export class CreateInsurerKeyValueCategoryDto {
  @ApiProperty({
    example: "uuid-insurer-1234",
    description: "Global insurer reference ID (g_insurer_id)",
    required: false,
  })
  @IsOptional()
  @IsString()
  gInsurerId?: string;
 @ApiProperty({ example: 'Parent Id', description: 'ParentId', required: false })
  @IsString()
  @IsOptional()
  parentCategoryId?: string;
  @ApiProperty({
    example: "Policy Category",
    description: "Unique category name (category_name)",
  })
  @IsString()
  categoryName: string;
 @ApiProperty({
    example: "IN",
    description: "Unique category code (code)",
  })
  @IsString()
   @Matches(/^[A-Z0-9_]+$/, {
    message: 'code must contain only uppercase letters (A-Z), numbers (0-9), and underscores (_)',
  })
    code: string;

  @ApiProperty({
    example: "Stores policy-related key values",
    description: "Description of this category (description)",
    required: false,
  })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({
    example: true,
    description: "Whether the category is active",
    required: false,
    default: true,
  })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean = true;
}

// ---------------------------- UPDATE ----------------------------

export class UpdateInsurerKeyValueCategoryDto extends PartialType(
  CreateInsurerKeyValueCategoryDto
) {}

export class DeleteInsKeyValyeCategDto {
   @ApiProperty({
    description: 'List of IDs to delete',
    example: ['id1', 'id2', 'id3'],
    type: [String],
  })
  @IsArray()
  @ArrayNotEmpty()
  @IsString({ each: true })
  ids: string[];
}

export class DeleteInskeyValueCateg {
   @ApiProperty({
    description: 'List of IDs to delete',
    example: ['id1', 'id2', 'id3'],
    type: [String],
  })
  @IsArray()
  @ArrayNotEmpty()
  @IsString({ each: true })
  ids: string[];
}

export class InsurerKeyValueCatListDto extends PaginationDto {
   @ApiPropertyOptional({ 
        description: 'filter by general insurer',
      })
      @IsOptional()
      gInsurerId?: string;
}