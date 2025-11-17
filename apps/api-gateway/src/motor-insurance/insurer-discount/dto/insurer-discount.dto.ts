import { ApiProperty } from "@nestjs/swagger";
import { Transform, Type } from "class-transformer";
import {
  ArrayNotEmpty,
  IsArray,
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from "class-validator";
export class CreateInsurerDiscountDto {
  @ApiProperty({ example: "g-insurer-uuid", description: "Global Insurer ID" })
  @IsString()
  @IsNotEmpty()
  gInsurerId: string;

  @ApiProperty({ example: "g-discount-uuid", description: "Global Discount ID" })
  @IsString()
  @IsNotEmpty()
  gDiscountId: string;

  @ApiProperty({ example: "Festive Offer", description: "Discount name" })
  @IsString()
  @MaxLength(255)
  name: string;

  @ApiProperty({ example: "FSTV01", description: "Unique discount code" })
  @IsString()
  @MaxLength(255)
  code: string;

  @ApiProperty({example : ' c1134688-9032-40e2-bc0e-c5f04fb3b984', description : 'general product id'})
  @IsString()
  gProductId : string;

  @ApiProperty({example : ' c1134688-9032-40e2-bc0e-c5f04fb3b984', description : 'general policy Type id'})
   @IsString()
  gPolicyTypeId : string;

  @ApiProperty({
    example: true,
    description: "Whether the discount is active",
    required: false,
  })
  @IsOptional()
  @Transform(({ value }) => value === "true" || value === true)
  @IsBoolean()
  isActive?: boolean = true;
}

export class UpdateInsurerDiscountDto {
  @ApiProperty({ example: "Festive Offer", description: "Discount name", required: false })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  name?: string;

  @ApiProperty({ example: "FSTV01", description: "Discount code", required: false })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  code?: string;

  @ApiProperty({ example: "g-insurer-uuid", description: "Global Insurer ID", required: false })
  @IsOptional()
  @IsString()
  gInsurerId?: string;

  @ApiProperty({ example: "g-discount-uuid", description: "Global Discount ID", required: false })
  @IsOptional()
  @IsString()
  gDiscountId?: string;

   @ApiProperty({example : ' c1134688-9032-40e2-bc0e-c5f04fb3b984', description : 'update general product id'})
  @IsString()
    @IsOptional()
  gProductId : string;

  @ApiProperty({example : ' c1134688-9032-40e2-bc0e-c5f04fb3b984', description : 'updategeneral policy Type id'})
   @IsString()
     @IsOptional()
  gPolicyTypeId : string;

  @ApiProperty({ example: true, description: "Active status", required: false })
  @IsOptional()
  @Transform(({ value }) => value === "true" || value === true)
  @IsBoolean()
  isActive?: boolean;
}

export class ListDiscountDto {
  @ApiProperty({ example: 1, required: false, description: "Page number for pagination" })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  page: number = 1;

  @ApiProperty({ example: 10, required: false, description: "Number of items per page" })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  limit: number = 10;

  @ApiProperty({  description: "Filter by global insurer ID", required: false })
  @IsOptional()
  @IsUUID()
  gInsurerId?: string;

  @ApiProperty({  description: "Filter by global discount ID", required: false })
  @IsOptional()
  @IsUUID()
  gDiscountId?: string;

  @ApiProperty({  description: "Sort by field", required: false })
  @IsOptional()
  @IsString()
  sortBy?: string = "createdAt";

  @ApiProperty({ description: "Sort order", required: false })
  @IsOptional()
  @IsString()
  sortOrder?: "asc" | "desc" = "desc";

  @ApiProperty({  description: "Search term", required: false })
  @IsOptional()
  @IsString()
  searchTerm?: string;

  @ApiProperty({  description: "Filter by active status", required: false })
  @IsOptional()
  @Transform(({ value }) => value === "true" || value === true)
  @IsBoolean()
  isActive?: boolean;

  @ApiProperty({ example: false, description: "Dropdown mode (light response)", required: false })
  @IsOptional()
  @Transform(({ value }) => value === "true" || value === true)
  @IsBoolean()
  dropdown?: boolean;
}
export class DeleteDiscountDto {
  @ApiProperty({
    description: "Array of discount IDs to delete",
    example: ["uuid-1", "uuid-2", "uuid-3"],
    type: [String],
  })
  @IsArray()
  @ArrayNotEmpty()
  @IsString({ each: true })
  @IsNotEmpty({ each: true })
  ids: string[];
}
