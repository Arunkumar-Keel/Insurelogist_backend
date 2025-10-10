import { ApiProperty } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsString, IsOptional, IsInt, IsBoolean, Min } from 'class-validator';

export class CreateGeneralKeyValueStoreDto {
  @ApiProperty({ example: 'a468d401-3796-4805-8be6-f00920a41905-cat-001', description: 'ID of the category this key belongs to' })
  @IsString()
  categoryId: string;

  @ApiProperty({ example: 'InsuranceType', description: 'Name of the key' })
  @IsString()
  keyName: string;

  

  @ApiProperty({ example: null, description: 'Parent key ID if nested', required: false, nullable: true })
  @IsOptional()
  @IsString()
  parentKeyId?: string | null;

  @ApiProperty({ example: 1, description: 'Sort order of the key within the category', required: false })
  @IsOptional()
  @IsInt()
  sortOrder?: number;

  @ApiProperty({ example: true, description: 'Whether this key is active', required: false })
  @IsOptional()
  @IsBoolean()
  active?: boolean;
}
export class UpdateGeneralKeyValueStoreDto {
  @ApiProperty({ example: 'uuid-cat-001', description: 'ID of the category', required: false })
  @IsOptional()
  @IsString()
  categoryId?: string;

  @ApiProperty({ example: 'InsuranceType', description: 'Updated key name', required: false })
  @IsOptional()
  @IsString()
  keyName?: string;

  

  @ApiProperty({ example: 'uuid-parent-002', description: 'Updated parent key ID', required: false, nullable: true })
  @IsOptional()
  @IsString()
  parentKeyId?: string | null;

  @ApiProperty({ example: 2, description: 'Updated sort order', required: false })
  @IsOptional()
  @IsInt()
  sortOrder?: number;

  @ApiProperty({ example: false, description: 'Whether the key is active', required: false })
  @IsOptional()
  @IsBoolean()
  active?: boolean;
}
export class ListGeneralKeyValueStoreDto {
  @ApiProperty({ example: 1, required: false })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = 1;

  @ApiProperty({ example: 10, required: false })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  limit: number = 10;

 
  @ApiProperty({ example: 'uuid-category-id', required: false })
  @IsOptional()
  @IsString()
  categoryId?: string;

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

export class SearchGeneralKeyValueStoreDto {
  @ApiProperty({ example: 'Ins', description: 'Search term for Key Value' })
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
