import { Prisma } from "@prisma/client-api-engine";
import { ApiProperty } from "@nestjs/swagger";
import { IsOptional, IsString, IsBoolean, IsObject } from "class-validator";
import { Type } from "class-transformer";

export class FieldDictionaryDto {
  @ApiProperty({ example: "Motor Name" })
  @IsString()
  name: string;

  @ApiProperty({ example: "Motor Insurance" })
  @IsString()
  label: string;

  @ApiProperty({ example: "uuid-of-data-type" })
  @IsOptional()
  @IsString()
  dataTypeId?: string;

  @ApiProperty({
    example: { minLength: 3, maxLength: 10, pattern: "^[A-Za-z0-9_]+$" },
    required: false,
    description: "Validation constraints for this field",
  })
  @IsOptional()
  @IsObject()
  @Type(() => Object)
  constraints?: Prisma.JsonValue;

  @ApiProperty({ example: "uuid-of-widget-type-id" })
  @IsOptional()
  @IsString()
  widgetTypeId?: string;

  @ApiProperty({
    example: { placeholder: "Enter your name", maxLength: 50 },
    required: false,
    description: "UI settings for the widget",
  })
  @IsOptional()
  @IsObject()
  @Type(() => Object)
  widgetOptions?: Prisma.JsonValue;

  @ApiProperty({ example: "uuid-of-field-category" })
  @IsOptional()
  @IsString()
  fieldCategoryId?: string;

  @ApiProperty({ example: true })
  @IsOptional()
  @IsBoolean()
  isRequired?: boolean;

  @ApiProperty({ example: "uuid-of-product" })
  @IsOptional()
  @IsString()
  gProductId?: string;

  @ApiProperty({ example: "This field is for Motor Insurance form" })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ example: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
