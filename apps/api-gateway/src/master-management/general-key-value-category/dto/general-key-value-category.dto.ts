import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsString, IsBoolean, IsNotEmpty, IsOptional, IsInt, Min } from 'class-validator';

export class CreateGeneralKeyValueCategoryDto {
  @ApiProperty({ example: 'InsuranceType', description: 'Name of the category' })
  @IsString()
  @IsNotEmpty({ message: 'categoryName is required' })
  categoryName: string;

  @ApiProperty({ example: 'Types of insurance', description: 'Description of the category', required: false })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiProperty({ example: true, description: 'Whether the category is active or not', required: false })
  @IsBoolean()
  @IsOptional()
  active?: boolean;
}
export class ListGeneralKeyValueCategoryFilterDto {
  @ApiProperty({ example: 1, description: 'Page number', required: false })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = 1;

  @ApiProperty({ example: 10, description: 'Items per page', required: false })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  limit: number = 10;

  

  @ApiProperty({ example: 'desc', description: 'Sort direction', required: false })
  @IsOptional()
  @IsString()
  sortOrder?: 'asc' | 'desc' = 'desc';

 
  @ApiProperty({ example: 'Insurance', description: 'Filter by categoryName', required: false })
  @IsOptional()
  @IsString()
  categoryName?: string;
}
export class UpdateGeneralKeyValueCategoryDto {
  @ApiProperty({ example: 'InsuranceType', description: 'Updated category name', required: false })
  @IsString()
  @IsOptional()
  categoryName?: string;

  @ApiProperty({ example: 'Types of insurance policies', description: 'Updated description', required: false })
  @IsString()
  @IsOptional()
  description?: string;

  
  @ApiProperty({ example: true, description: 'Whether the category is active', required: false })
  @IsBoolean()
  @IsOptional()
  active?: boolean;
}