import { PaginationDto } from "@app/shared/dtos/pagination.dto";
import { ApiProperty, ApiPropertyOptional, PartialType } from "@nestjs/swagger";
import { Transform, Type } from "class-transformer";
import {
  IsString,
  IsOptional,
  IsBoolean,
  IsInt,
  MaxLength,
  Min,
  IsUUID,
  IsArray,
  ArrayNotEmpty,
  IsNotEmpty,
  IsIn,
} from "class-validator";

export class CreateAddonsDto {
  @ApiProperty({
    example: "HDFC Bank Finance",
    description: "Name of the addon",
  })
  @IsString()
  @MaxLength(255)
  name: string;

  @ApiProperty({
    example: "Finance description",
    description: "Description of the addon",
  })
  @IsOptional()
  @IsString()
  description: string;

  @ApiProperty({
    example: true,
    description: "Whether this addon is auto applied",
  })
  @IsBoolean()
  autoApply: boolean;

  @ApiProperty({
    example: false,
    description: "Whether this addon is mandatory",
  })
  @IsBoolean()
  mandatory: boolean;

  @ApiProperty({ example: true, description: "Whether the addon is active" })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiProperty({
    example: ["uuid-of-product-1", "uuid-of-product-2"],
    description: "IDs of the products",
    type: [String],
  })
  @IsArray()
  @ArrayNotEmpty()
  @IsUUID("all", { each: true })
  productIds: string[];

  @ApiProperty({
    example: ["uuid-of-policy-type-1", "uuid-of-policy-type-2"],
    description: "IDs of the policy types",
    type: [String],
  })
  @IsArray()
  @ArrayNotEmpty()
  @IsUUID("all", { each: true })
  policyTypeIds: string[];

  @ApiProperty({
    example: "uuid-of-motor-Category-id",
    description: "product two wheeler or pravite card id ",
  })
  @IsString()
  @MaxLength(255)
  motorCategoryId: string;

  @ApiProperty({
    example: false,
    description: "",
  })
  @IsBoolean()
  isPreviousPolicy: boolean;

  @ApiProperty({
    example: 0,
    required: false,
    description: "Display sort order of the addon",
  })
  @IsOptional()
  @IsInt()
  sortOrder?: number;
}

export class UpdateAddonsDto extends PartialType(CreateAddonsDto) {}

export class ListAddonsDto extends PaginationDto {
  @ApiPropertyOptional({
    description: "Field to sort results by: 'name', 'sortOrder' (or 'order'), 'createdAt'",
    example: "name",
    enum: ["name", "sortOrder", "order", "createdAt"],
    default: "sortOrder",
  })
  @IsOptional()
  @IsString()
  declare sortBy?: string;

  @ApiPropertyOptional({
    description: "Sort direction: 'asc' or 'desc'",
    example: "asc",
    enum: ["asc", "desc"],
    default: "asc",
  })
  @IsOptional()
  @IsIn(["asc", "desc", "ASC", "DESC"])
  declare sortOrder?: "asc" | "desc";

  @ApiProperty({
    example: false,
    required: false,
    description: "Filter by mandatory status",
  })
  @IsOptional()
  @Transform(({ value }) => value === "true" || value === true)
  @IsBoolean()
  mandatory?: boolean;

  @ApiProperty({ required: false, description: "Filter by product ID" })
  @IsOptional()
  @IsUUID()
  productId?: string;

  @ApiProperty({ required: false, description: "Filter by policy type ID" })
  @IsOptional()
  @IsUUID()
  policyTypeId?: string;

  @ApiProperty({ required: false, description: "Filter by motor Category Id" })
  @IsOptional()
  @IsUUID()
  motorCategoryId?: string;

  @ApiProperty({ required: false, description: "Filter by category ID" })
  @IsOptional()
  @IsString()
  categoryId?: string;

  @ApiProperty({ required: false, description: "Filter by isGeneral status" })
  @IsOptional()
  @Transform(({ value }) => value === "true" || value === true ? true : value === "false" || value === false ? false : undefined)
  @IsBoolean()
  isGeneral?: boolean;
}

export class SearchAddonsDto {
  @ApiProperty({ example: "Ins", description: "Search term for addon" })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiProperty({ example: 1, description: "Page number for pagination" })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiProperty({ example: 10, description: "Number of items per page" })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  limit?: number = 10;
}
