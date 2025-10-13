import { ApiProperty, PartialType } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsString, IsOptional, IsBoolean, IsInt, MaxLength, Min, IsUUID, IsArray, ArrayNotEmpty, IsNotEmpty } from 'class-validator';

export class CreateInsurerAddonsDto {
  @ApiProperty({ example: 'IPLINS001', description: 'Insurer unique ID' })
  @IsString()
  @MaxLength(100)
  iplInsurerId: string;

  @ApiProperty({ example: 'ADDON001', description: 'IPL Addon unique ID' })
  @IsString()
  @MaxLength(100)
  iplAddonId: string;

  @ApiProperty({ example: 'INSADDON001', description: 'Insurer-specific Addon ID' })
  @IsString()
  @MaxLength(100)
  insAddonId: string;

  @ApiProperty({ example: 'HDFC Bank Finance', description: 'Name of the addon' })
  @IsString()
  @MaxLength(255)
  name: string;

  @ApiProperty({ example: true, description: 'Whether the addon is active' })
  @IsOptional()
  @IsBoolean()
  active?: boolean = true;

 
}

export class UpdateInsurerAddonsDto extends PartialType(CreateInsurerAddonsDto) { }

export class ListInsurerAddonsDto {
  @ApiProperty({ example: 1, required: false, description: 'Page number for pagination' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  page: number = 0;

  @ApiProperty({ example: 10, required: false, description: 'Number of items per page' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  limit: number = 0;

  @ApiProperty({ example: 'HDFC', required: false, description: 'Filter by addon name' })
  @IsOptional()
  @IsString()
  name?: string;

 
  @ApiProperty({ example: false, required: false, description: 'Filter by mandatory status' })
  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  @IsBoolean()
  mandatory?: boolean;

  @ApiProperty({ example: 'uuid-of-product', required: false, description: 'Filter by product ID' })
  @IsOptional()
  @IsUUID()
  productId?: string;

  

  @ApiProperty({ example: 'uuid-of-policy-type', required: false, description: 'Filter by policy type ID' })
  @IsOptional()
  @IsUUID()
  policyTypeId?: string;

  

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

export class SearchInsurerAddonsDto {
  @ApiProperty({ example: 'Ins', description: 'Search term for addon' })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiProperty({ example: 1, description: 'Page number for pagination' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiProperty({ example: 10, description: 'Number of items per page' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  limit?: number = 10;
}
export class DeleteInsurerAddonDto {
  @ApiProperty({
    description: 'Array of Addon IDs to delete',
    example: ['uuid-1', 'uuid-2', 'uuid-3'],
    type: [String],
  })
  @IsArray()
  @ArrayNotEmpty()
  @IsString({ each: true })
  @IsNotEmpty({ each: true })
  ids: string[];
}