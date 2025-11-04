import { PaginationDto } from "@app/shared/dtos/pagination.dto";
import { ApiProperty, ApiPropertyOptional, PartialType } from "@nestjs/swagger";
import { IsString, IsBoolean, IsOptional, IsArray, ArrayNotEmpty } from "class-validator";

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
    description: "Whether the category is active (is_active)",
    required: false,
    default: true,
  })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean = true;

  @ApiProperty({
    example: false,
    description: "Whether the category is deleted (is_deleted)",
    required: false,
    default: false,
  })
  @IsOptional()
  @IsBoolean()
  isDeleted?: boolean = false;

  @ApiProperty({
    example: "admin",
    description: "User who created this record (created_by)",
    required: false,
  })
  @IsOptional()
  @IsString()
  createdBy?: string;

  @ApiProperty({
    example: "admin",
    description: "User who last updated this record (updated_by)",
    required: false,
  })
  @IsOptional()
  @IsString()
  updatedBy?: string;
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