import { ApiProperty, PartialType } from "@nestjs/swagger";
import { IsString, IsBoolean, IsOptional, IsInt } from "class-validator";

export class CreateInsurerKeyValueStoreDto {
  @ApiProperty({ example: "uuid-1234", description: "Insurer ID" })
  @IsString()
  iplInsurerId: string;

  @ApiProperty({ example: "uuid-cat-5678", description: "Category ID" })
  @IsString()
  categoryId: string;

  @ApiProperty({ example: "IPL-001", description: "Insurer-specific ID" })
  @IsString()
  iplId: string;

  @ApiProperty({ example: "FuelType", description: "Unique key name" })
  @IsString()
  keyName: string;

  @ApiProperty({ example: "uuid-val-9999", description: "Insurer value ID" })
  @IsString()
  insurerValueId: string;

  @ApiProperty({ example: "uuid-parent-2222", description: "Optional parent key ID", required: false })
  @IsOptional()
  @IsString()
  parentKeyId?: string;

  @ApiProperty({ example: 1, description: "Sort order of the key", required: false })
  @IsOptional()
  @IsInt()
  sortOrder?: number = 0;

  @ApiProperty({ example: true, description: "Whether the key is active" })
  @IsOptional()
  @IsBoolean()
  active?: boolean = true;

  @ApiProperty({ example: false, description: "Whether the key is deleted" })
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

// Update DTO: all fields optional automatically
export class UpdateInsurerKeyValueStoreDto extends PartialType(CreateInsurerKeyValueStoreDto) {}
