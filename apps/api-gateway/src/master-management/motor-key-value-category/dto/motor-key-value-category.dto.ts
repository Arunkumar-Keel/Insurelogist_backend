import { PaginationDto } from '@app/shared/dtos/pagination.dto';
import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsBoolean, IsNotEmpty, IsOptional } from 'class-validator';

export class CreateKeyValueCategoryDto {
  @ApiProperty({ example: 'InsuranceType', description: 'Name of the category' })
  @IsString()
  @IsNotEmpty({ message: 'categoryName is required' })
  categoryName: string;
  @ApiProperty({ example: 'Parent Id', description: 'ParentId', required: false })
  @IsString()
  @IsOptional()
  parentCategoryId?: string;
  @ApiProperty({ example: 'Types of insurance', description: 'Description of the category', required: false })
  @IsString()
  @IsOptional()
  description?: string;
  @ApiProperty({ example: true, description: 'ID format for the category' })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;


}

export class ListCategoryFilterDto  extends PaginationDto{
  
  @ApiProperty({ description: 'ParentId', required: false })
  @IsString()
  @IsOptional()
  parentCategoryId?: string;

}
export class UpdateKeyValueCategoryDto {
  @ApiProperty({ example: 'InsuranceType', description: 'Updated category name', required: false })
  @IsString()
  @IsOptional()
  categoryName?: string;
  @ApiProperty({ example: 'Parent Id', description: 'ParentId', required: false })
  @IsString()
  @IsOptional()
  parentCategoryId?: string;
  @ApiProperty({ example: 'Types of insurance policies', description: 'Updated description', required: false })
  @IsString()
  @IsOptional()
  description?: string;


  @ApiProperty({ example: true, description: 'Whether the category is active', required: false })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}

