import { PaginationDto } from '@app/shared/dtos/pagination.dto';
import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsBoolean, IsNotEmpty, IsOptional, Matches} from 'class-validator';

export class CreateGeneralKeyValueCategoryDto {
  @ApiProperty({ example: 'InsuranceType', description: 'Name of the category' })
  @IsString()
  @IsNotEmpty({ message: 'categoryName is required' })
  categoryName: string;
 @ApiProperty({ example: 'IT', description: 'code of the category' })
  @IsString()
  @IsNotEmpty({ message: 'code is required' })
 @Matches(/^[A-Z0-9_]+$/, {
  message: 'code must contain only uppercase letters (A-Z), numbers (0-9), and underscores (_)',
})
  code: string;
  @ApiProperty({ example: 'Types of insurance', description: 'Description of the category', required: false })
  @IsString()
  @IsOptional()
  description?: string;
  @ApiProperty({ example: 'Parent Id', description: 'ParentId', required: false })
  @IsString()
  @IsOptional()
  parentCategoryId?: string;


  @ApiProperty({ example: true, description: 'Whether the category is active or not', required: false })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;

}
export class ListGeneralKeyValueCategoryFilterDto extends PaginationDto{
 
  @ApiProperty({  description: 'ParentId', required: false })
  @IsString()
  @IsOptional()
  parentCategoryId?: string;

  
 

}
export class UpdateGeneralKeyValueCategoryDto {
  @ApiProperty({ example: 'InsuranceType', description: 'Updated category name', required: false })
  @IsString()
  @IsOptional()
  categoryName?: string;
   @ApiProperty({example: 'IT', description: 'Code', required: false })
   @Matches(/^[A-Z0-9_]+$/, {
  message: 'code must contain only uppercase letters (A-Z), numbers (0-9), and underscores (_)',
})
  @IsOptional()
  code?: string;
  @ApiProperty({ example: 'ParentId', description: 'ParentId', required: false })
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

export class ListGeneralKeyValueCategoryProductDto {
 
  @ApiProperty({  description: 'code', required: false })
  @IsString()
  @IsOptional()
  code?: string;

  
 

}