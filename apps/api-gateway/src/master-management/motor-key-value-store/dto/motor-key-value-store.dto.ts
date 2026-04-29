import { PaginationDto } from "@app/shared/dtos/pagination.dto";
import { ApiProperty } from "@nestjs/swagger";
import { Transform, Type } from "class-transformer";
import {
  IsString,
  IsOptional,
  IsInt,
  IsBoolean,
  Min,
  IsArray,
  ArrayNotEmpty,
  IsNotEmpty,
} from "class-validator";

export class CreateMotorKeyValueStoreDto {
  @ApiProperty({
    example: "a468d401-3796-4805-8be6-f00920a41905-cat-001",
    description: "ID of the category this key belongs to",
  })
  @IsString()
  categoryId: string;

  @ApiProperty({ example: "InsuranceType", description: "Name of the key" })
  @IsString()
  keyName: string;

  @ApiProperty({
    example: null,
    description: "Parent key ID if nested",
    required: false,
    nullable: true,
  })
  @IsOptional()
  @IsString()
  parentKeyId?: string | null;

  @ApiProperty({
    example: 1,
    description: "Sort order of the key within the category",
    required: false,
  })
  @IsOptional()
  @IsInt()
  sortOrder?: number;

  @ApiProperty({
    example: true,
    description: "Whether this key is active",
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiProperty({
    example: true,
    description: "Whether is two wheeler means false",
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  isTW?: boolean;
}
export class UpdateMotorKeyValueStoreDto {
  @ApiProperty({
    example: "uuid-cat-001",
    description: "ID of the category",
    required: false,
  })
  @IsOptional()
  @IsString()
  categoryId?: string;

  @ApiProperty({
    example: "InsuranceType",
    description: "Updated key name",
    required: false,
  })
  @IsOptional()
  @IsString()
  keyName?: string;

  @ApiProperty({
    example: "uuid-parent-002",
    description: "Updated parent key ID",
    required: false,
    nullable: true,
  })
  @IsOptional()
  @IsString()
  parentKeyId?: string | null;

  @ApiProperty({
    example: 2,
    description: "Updated sort order",
    required: false,
  })
  @IsOptional()
  @IsInt()
  sortOrder?: number;

  @ApiProperty({
    example: false,
    description: "Whether the key is active",
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiProperty({
    example: true,
    description: "Whether is two wheeler means false",
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  isTW?: boolean;
}
export class ListMotorKeyValueStoreDto extends PaginationDto {
  @ApiProperty({ description: "Category Id", required: false })
  @IsString()
  @IsOptional()
  categoryId?: string;
  @ApiProperty({ description: "Code", required: false })
  @IsString()
  @IsOptional()
  code?: string;

  @ApiProperty({ description: "parent key ID", required: false })
  @IsOptional()
  @IsString()
  parentKeyId?: string;

  @ApiProperty({ example: false, description: "parent", required: false })
  @IsOptional()
  @Transform(({ value }) => value === "true" || value === true)
  @IsBoolean()
  parent?: boolean;
  
  @ApiProperty({ example: false, description: "pass if two wheeler means true", required: false })
  @IsOptional()
  @Transform(({ value }) => value === "true" || value === true)
  @IsBoolean()
  isTW?: boolean;
}

export class SearchCategoryDto {
  @ApiProperty({ example: "Ins", description: "Search term for category name" })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiProperty({ example: 1, description: "Page number" })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiProperty({ example: 10, description: "Items per page" })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  limit?: number = 10;
}
