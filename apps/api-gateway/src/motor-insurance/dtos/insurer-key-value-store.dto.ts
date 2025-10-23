import { ApiProperty, PartialType } from "@nestjs/swagger";
import { IsString, IsBoolean, IsOptional } from "class-validator";

// ---------------------------- CREATE ----------------------------

export class CreateInsurerKeyValueStoreDto {
  @ApiProperty({
    example: "uuid-insurer-1234",
    description: "Global insurer reference ID (g_insurer_id)",
  })
  @IsString()
  gInsurerId: string;

  @ApiProperty({
    example: "uuid-category-5678",
    description: "Reference to category ID (category_id)",
  })
  @IsString()
  categoryId: string;

  @ApiProperty({
    example: "uuid-basekvs-9012",
    description: "Reference to base KVS ID from master (base_kvs_id)",
  })
  @IsString()
  baseKvsId: string;

  @ApiProperty({
    example: "BT0001",
    description: "Unique code for insurer key-value (code)",
  })
  @IsString()
  code: string;

  @ApiProperty({
    example: "FuelType",
    description: "Unique key name (key_name)",
  })
  @IsString()
  keyName: string;

  @ApiProperty({
    example: "uuid-parent-2222",
    description: "Optional parent key reference (parent_key_id)",
    required: false,
  })
  @IsOptional()
  @IsString()
  parentKeyId?: string;

  @ApiProperty({
    example: true,
    description: "Whether this key-value is active (is_active)",
    required: false,
    default: true,
  })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean = true;

  @ApiProperty({
    example: false,
    description: "Whether this key-value is deleted (is_deleted)",
    required: false,
    default: false,
  })
  @IsOptional()
  @IsBoolean()
  isDeleted?: boolean = false;

  @ApiProperty({
    example: "admin",
    description: "User who created this record (created_by)",
    required: false,
  })
  @IsOptional()
  @IsString()
  createdBy?: string;

  @ApiProperty({
    example: "admin",
    description: "User who last updated this record (updated_by)",
    required: false,
  })
  @IsOptional()
  @IsString()
  updatedBy?: string;

  @ApiProperty({
    example: "admin",
    description: "User who deleted this record (deleted_by)",
    required: false,
  })
  @IsOptional()
  @IsString()
  deletedBy?: string;
}

// ---------------------------- UPDATE ----------------------------

export class UpdateInsurerKeyValueStoreDto extends PartialType(
  CreateInsurerKeyValueStoreDto
) {}
