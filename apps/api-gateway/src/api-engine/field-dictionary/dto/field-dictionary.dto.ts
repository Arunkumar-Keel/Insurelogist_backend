import { ApiProperty } from "@nestjs/swagger";
import { IsOptional, IsString, IsBoolean, IsObject } from "class-validator";
import { Type } from "class-transformer";
import { PaginationDto } from "@app/shared/dtos/pagination.dto";

export class FieldDictionaryDto {
  @ApiProperty({ example: "Motor Name" })
  @IsString()
  name: string;

  @ApiProperty({ example: "Motor Insurance" })
  @IsString()
  label: string;

  @ApiProperty({ example: "uuid-of-data-type" })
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
  constraints?: string;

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
  widgetOptions?: string;

  @ApiProperty({ example: "uuid-of-field-category" })
  @IsString()
  fieldCategoryId?: string;

  @ApiProperty({ example: true })
  @IsOptional()
  @IsBoolean()
  isRequired?: boolean;

  @ApiProperty({ example: "uuid-of-product" })
  @IsString()
  gProductId?: string;

  @ApiProperty({ example: "uuid-of-subproduct" })
  @IsOptional()
  @IsString()
  gSubProductId?: string;

  @ApiProperty({ example: "This field is for Motor Insurance form" })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ example: "This field is for Motor Insurance form" })
  @IsOptional()
  @IsString()
  dataSourceType?: string;

  @ApiProperty({ example: {} })
  @IsOptional()
  @IsObject()
  @Type(() => Object) 
  dataSourceConfig?: string;


  @ApiProperty({ example: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

 
}


export class UpdateFieldDictionaryDto {
  @ApiProperty({ example: "Motor Name" })
  @IsOptional()
  @IsString()
  name: string;

  @ApiProperty({ example: "Motor Insurance" })
  @IsOptional()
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
  constraints?: string;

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
  widgetOptions?: string;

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

  @ApiProperty({ example: "uuid-of-subproduct" })
  @IsOptional()
  @IsString()
  gSubProductId?: string;

  @ApiProperty({ example: "This field is for Motor Insurance form" })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ example: "This field is for Motor Insurance form" })
  @IsOptional()
  @IsString()
  dataSourceType?: string;

  @ApiProperty({ example: "This field is for Motor Insurance form" })
  @IsOptional()
  @IsObject()
  @Type(() => Object) 
  dataSourceConfig?: string;
  
  @ApiProperty({ example: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class ListFieldDictionaryDto extends PaginationDto {

  @ApiProperty({ description: 'fieldCategoryId', required: false })
  @IsString()
  @IsOptional()
  fieldCategoryId?: string;
  @ApiProperty({ description: 'gProductId', required: false })
  @IsString()
  @IsOptional()
  gProductId?: string;
  @ApiProperty({ description: 'widgetTypeId', required: false })
  @IsString()
  @IsOptional()
  widgetTypeId?: string;
  @ApiProperty({ description: 'dataTypeId', required: false })
  @IsString()
  @IsOptional()
  dataTypeId?: string;


}