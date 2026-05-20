import { PaginationDto } from "@app/shared/dtos/pagination.dto";
import { ApiProperty, PartialType } from "@nestjs/swagger";
import { Transform, Type } from "class-transformer";
import {
  IsString,
  IsOptional,
  IsBoolean,
  MaxLength,
  IsNumber,
  IsUUID,
  IsArray,
  IsObject,
} from "class-validator";

export class CreateGeneralDiscountDto {
  @ApiProperty({
    example: "Festive Offer",
    description: "Name of the discount",
  })
  @IsString()
  @MaxLength(255)
  name: string;

  @ApiProperty({
    example: "Discount during festivals",
    description: "Description of the discount",
    required: false,
  })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  description?: string;

  @ApiProperty({
    example: 1000.0,
    description: "Maximum limit of the discount",
    required: false,
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  maxLimit?: number;

  @ApiProperty({
    example: false,
    description: "Whether the discount is auto applied",
  })
  @IsBoolean()
  autoApply: boolean;

  @ApiProperty({
    example: false,
    description: "Whether the discount is mandatory",
  })
  @IsBoolean()
  mandatory: boolean;

  @ApiProperty({ example: true, description: "Whether the discount is active" })
  @IsBoolean()
  isActive: boolean;

  @ApiProperty({ example: "f3e1c8b9-7d33-48c3-902c-7d79f9c8eabc" })
  @IsUUID()
  productId: string;

  @ApiProperty({ example: "d2a1c3f4-9c45-41aa-bd21-6b234ddc123f" })
  @IsArray()
  @IsUUID("4", { each: true })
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
  })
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

export class UpdateGeneralDiscountDto extends PartialType(
  CreateGeneralDiscountDto,
) {}

export class ListDiscountDto extends PaginationDto {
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

  @ApiProperty({ required: false, description: "Filter by motor Category Id" })
  @IsOptional()
  @IsUUID()
  motorCategoryId?: string;
}
