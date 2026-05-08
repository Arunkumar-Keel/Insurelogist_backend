import { PaginationDto } from "@app/shared/dtos/pagination.dto";
import { ApiProperty, PartialType } from "@nestjs/swagger";
import { Transform, Type } from "class-transformer";
import {
  IsBoolean,
  IsOptional,
  IsString,
  MaxLength,
  IsInt,
  Min,
  IsUUID,
  IsArray,
  ArrayNotEmpty,
  IsNotEmpty,
  IsObject,
} from "class-validator";

export class CreateGeneralCoveragesDto {
  @ApiProperty({
    example: "Accidental Damage",
    description: "Name of the coverage",
  })
  @IsString()
  @MaxLength(255)
  name: string;

  @ApiProperty({
    example: "Covers accidental damage expenses",
    description: "Description of the coverage",
  })
  @IsOptional()
  @IsString()
  description: string;

  @ApiProperty({
    example: "uuid-of-coverage-type",
    description: "Coverage type ID",
  })
  @IsUUID()
  coverageTypeId: string;

  @ApiProperty({
    example: true,
    description: "Whether this coverage is auto applied",
  })
  @IsOptional()
  @IsBoolean()
  autoApply: boolean;

  @ApiProperty({
    example: false,
    description: "Whether this coverage is mandatory",
  })
  @IsOptional()
  @IsBoolean()
  mandatory: boolean;

  @ApiProperty({
    example: true,
    description: "Whether the coverage is active",
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiProperty({
    example: "uuid-of-product",
    description: "Product ID to map this coverage",
  })
  @IsUUID()
  productId: string;

  @ApiProperty({
    example: ["uuid-of-policy-type"],
    description: "Policy type IDs for mapping",
    isArray: true,
  })
  @IsArray()
  @IsUUID("all", { each: true })
  policyTypeId: string[];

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
     required: false,
  })
  @Transform(({ value }) => {
    if (typeof value === "string") {
      const val = value.toLowerCase().trim();

      if (val === "true" || val === "1") return true;
      if (val === "false" || val === "0") return false;

      return undefined; // important for @IsOptional()
    }
    return value;
  })
  @IsOptional()
  @IsBoolean()
  isPreviousPolicy?: boolean;

  @ApiProperty({
    example: {
      sourceType: "INPUT_VALUE",
      sourceOptionCode: "Eg_0001",
    },
    description: "Custom configuration (JSON)",
    required: true,
  })
  @Transform(({ value }) => {
    if (typeof value === "string") {
      try {
        return JSON.parse(value);
      } catch {
        throw new Error("mappingConfig must be valid JSON");
      }
    }
    return value;
  })
  @IsObject()
  config?: string;
}

export class UpdateCoveragedto extends PartialType(CreateGeneralCoveragesDto) {}

export class ListGeneralCoveragesDto extends PaginationDto {
  @ApiProperty({
    description: "Product ID to map this coverage",
    required: false,
  })
  @IsOptional()
  @IsUUID()
  productId: string;

  @ApiProperty({ description: "Policy type ID for mapping", required: false })
  @IsOptional()
  @IsUUID()
  policyTypeId: string;
  @ApiProperty({ description: "coverageType ID for mapping", required: false })
  @IsOptional()
  @IsUUID()
  coverageTypeId: string;

  @ApiProperty({ required: false, description: "Filter by motor Category Id" })
  @IsOptional()
  @IsUUID()
  motorCategoryId?: string;
}

export class SearchGeneralCoverageDto {
  @ApiProperty({
    example: "Ins",
    description: "Search term for coverages name",
  })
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
