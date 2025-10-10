import { ApiProperty, PartialType } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsString, IsOptional, IsBoolean, IsInt, MaxLength, Min } from 'class-validator';

export class CreateGeneralFinancerListDto {
  @ApiProperty({ example: 'HDFC Bank Finance', description: 'Name of the financer' })
  @IsString()
  @MaxLength(255)
  name: string;

  @ApiProperty({ example: 1, description: 'Sorting order of the financer' })
  @IsOptional()
  @IsInt()
  sortOrder?: number;

  @ApiProperty({ example: true, description: 'Whether the financer is active' })
  @IsOptional()
  @IsBoolean()
  active?: boolean;

  @ApiProperty({ example: 'system-user', description: 'Creator ID' })
  @IsOptional()
  @IsString()
  createdBy?: string;

}
export class UpdateGeneralFinancerListDto extends PartialType(CreateGeneralFinancerListDto) {}

export class ListGeneralFinancerListDto {
  @ApiProperty({ example: 1, required: false, description: 'Page number (pagination)' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = 1;

  @ApiProperty({ example: 10, required: false, description: 'Items per page (pagination)' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  limit: number = 10;

  @ApiProperty({ example: 'HDFC', required: false, description: 'Filter by financer name (search)' })
  @IsOptional()
  @IsString()
  name?: string;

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
}

export class SearchGeneralFinancerListDto {
  @ApiProperty({ example: 'Ins', description: 'Search term for financer' })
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


