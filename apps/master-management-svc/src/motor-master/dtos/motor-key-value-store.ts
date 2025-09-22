import { ApiProperty, PartialType } from "@nestjs/swagger";
import { Type } from "class-transformer";
import { IsBoolean, IsString, IsOptional, IsInt, Min } from "class-validator";

export class CreateKeyValueStoreDto {
  @IsString()
  categoryId: string; 
  @IsString()
  keyName: string; 

  

  @IsOptional()
  @IsString()
  parentKeyId?: string | null; 
  @IsOptional()
  @IsInt()
  sortOrder?: number;

  @IsOptional()
  @IsBoolean()
  active?: boolean; 
}

// For update, all fields are optional
export class UpdateKeyValueStoreDto extends PartialType(CreateKeyValueStoreDto) {}

export class ListKeyValueStoreDto {
  @ApiProperty({ example: 1, description: "Page number", required: false })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = 1;

  @ApiProperty({ example: 10, description: "Number of items per page", required: false })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  limit: number = 10;

  @ApiProperty({ example: "InsuranceTypes", description: "Filter by keyName", required: false })
  @IsOptional()
  @IsString()
  keyName?: string;

  @ApiProperty({ example: "a468d401-3796-4805-8be6-f00920a41905", description: "Filter by categoryId", required: false })
  @IsOptional()
  @IsString()
  categoryId?: string;
}
export class SearchKeyValueStoreDto {
  @ApiProperty({ example: 'Insurance', description: 'Search term', required: false })
  @IsOptional()
  @IsString()
  search?: string;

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
}