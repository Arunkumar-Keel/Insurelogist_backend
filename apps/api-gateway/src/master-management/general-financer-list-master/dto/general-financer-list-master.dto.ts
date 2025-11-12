import { ApiProperty, PartialType } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsString, IsOptional, IsBoolean, IsInt, MaxLength, Min, IsArray, ArrayNotEmpty, IsNotEmpty } from 'class-validator';

export class CreateGeneralFinancerListDto {
  @ApiProperty({ example: 'HDFC Bank Finance', description: 'Name of the financer' })
  @IsString()
  @MaxLength(255)
  name: string;

  @ApiProperty({ example: 1, description: 'Sorting order of the financer' })
  @IsOptional()
  @IsInt()
   @Type(() => Number)
  @Transform(({ value }) => (value !== undefined && value !== null && value !== '' ? parseInt(value, 10) : undefined))
  sortOrder?: number;

       @ApiProperty({
    type: 'string',
    format: 'binary',
    description: "Logo file for the financer (optional)",
    required: false,
  })
   @IsOptional()
  logo?: any;

  @ApiProperty({ example: true, description: 'Whether the financer is active' })
  @IsOptional()
  @IsBoolean()
    @Transform(({ value }) => {
    if (value === 'true' || value === true) return true;
    if (value === 'false' || value === false) return false;
    return value;
  })
  isActive?: boolean;
}
export class UpdateGeneralFinancerListDto extends PartialType(CreateGeneralFinancerListDto) {}

export class ListGeneralFinancerListDto {
  @ApiProperty({ required: false, description: 'Page number (pagination)' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  page: number = 0;

  @ApiProperty({required: false, description: 'Items per page (pagination)' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  limit: number = 0;

 @ApiProperty({  description: 'Sort by field', required: false })
   @IsOptional()
   @IsString()
   sortBy?: string = "createdAt";
 
   @ApiProperty({  description: 'Sort order', required: false })
   @IsOptional()
   @IsString()
   sortOrder?: 'asc' | 'desc' = 'desc';
 
   @ApiProperty({  description: 'Search term', required: false })
   @IsOptional()
   @IsString()
   searchTerm?: string;
   @ApiProperty({ description: 'Filter by active status', required: false })
   @IsOptional()
   @Transform(({ value }) => value === 'true' || value === true)
   isActive?: boolean;

    @ApiProperty({ description: "Dropdown flag", required: false  })
     @IsOptional()
     @Transform(({ value }) => value === "true" || value === true)
     @IsBoolean()
     dropdown?: boolean;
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


