import { ApiProperty, PartialType } from "@nestjs/swagger";
import { IsString, IsBoolean, IsOptional } from "class-validator";

export class CreateInsurerKeyValueCategoryDto {
  @ApiProperty({ example: "uuid-1234", description: "Optional Insurer ID" })
  @IsOptional()
  @IsString()
  iplInsurerId?: string;
  @ApiProperty({ example: "uuid-1234", description: "Optional Insurer ID" })
  @IsOptional()
  @IsString()
  parentCategoryId?: string
  @ApiProperty({ example: "Policy Category", description: "Unique category name" })
  @IsString()
  categoryName: string;

  @ApiProperty({ example: "IPL-XXXX-123", description: "ID format for the insurer", required: false })
  @IsOptional()
  @IsString()
  iplIdFormat?: string;

  @ApiProperty({ example: "This category stores policy related keys", required: false })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ example: true, description: "Whether the category is active" })
  @IsOptional()
  @IsBoolean()
  active?: boolean = true;

  @ApiProperty({ example: false, description: "Whether the category is deleted" })
  @IsOptional()
  @IsBoolean()
  deleted?: boolean = false;

  @ApiProperty({ example: "admin", description: "User who created this record", required: false })
  @IsOptional()
  @IsString()
  createdBy?: string;

  @ApiProperty({ example: "admin", description: "User who last updated this record", required: false })
  @IsOptional()
  @IsString()
  updatedBy?: string;
}

// Update DTO automatically makes all fields optional
export class UpdateInsurerKeyValueCategoryDto extends PartialType(CreateInsurerKeyValueCategoryDto) { }
