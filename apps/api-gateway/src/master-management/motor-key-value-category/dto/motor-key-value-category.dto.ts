import { ApiProperty } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsString, IsBoolean, IsNotEmpty, IsOptional, IsInt, IsArray, ArrayNotEmpty } from 'class-validator';

export class CreateKeyValueCategoryDto {
  @ApiProperty({ example: 'InsuranceType', description: 'Name of the category' })
  @IsString()
  @IsNotEmpty({ message: 'categoryName is required' })
  categoryName: string;
  @ApiProperty({ example: 'Parent Id', description: 'ParentId', required: false })
  @IsString()
  @IsOptional()
  parentId?: string;
  @ApiProperty({ example: 'Types of insurance', description: 'Description of the category', required: false })
  @IsString()
  @IsNotEmpty()
  description?: string;
  @ApiProperty({ example: true, description: 'ID format for the category' })
  @IsBoolean()
  @IsOptional()
  active?: boolean;


}

export class ListCategoryFilterDto {
  @ApiProperty({ example: 1, description: 'Page number', required: false })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  page: number = 0;

  @ApiProperty({ example: 10, description: 'Items per page', required: false })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  limit: number = 0;
  @ApiProperty({ example: 'Parent Id', description: 'ParentId', required: false })
  @IsString()
  @IsOptional()
  parentId?: string;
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

  @ApiProperty({ example: false, description: "Dropdown flag", required: false })
  @IsOptional()
  @Transform(({ value }) => value === "true" || value === true)
  @IsBoolean()
  dropdown?: boolean;

}
export class UpdateKeyValueCategoryDto {
  @ApiProperty({ example: 'InsuranceType', description: 'Updated category name', required: false })
  @IsString()
  @IsOptional()
  categoryName?: string;
  @ApiProperty({ example: 'Parent Id', description: 'ParentId', required: false })
  @IsString()
  @IsOptional()
  parentId?: string;
  @ApiProperty({ example: 'Types of insurance policies', description: 'Updated description', required: false })
  @IsString()
  @IsOptional()
  description?: string;


  @ApiProperty({ example: true, description: 'Whether the category is active', required: false })
  @IsBoolean()
  @IsOptional()
  active?: boolean;
}

export class DeleteMotorKeyValueCategoryDto {
  @ApiProperty({
    description: 'Array of General Key Value Category  IDs to delete',
    example: ['uuid-1', 'uuid-2', 'uuid-3'],
    type: [String],
  })
  @IsArray()
  @ArrayNotEmpty()
  @IsString({ each: true })
  @IsNotEmpty({ each: true })
  ids: string[];
}