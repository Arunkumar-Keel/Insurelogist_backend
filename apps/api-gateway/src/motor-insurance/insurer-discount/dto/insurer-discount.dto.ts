import { PartialType } from "@nestjs/mapped-types";
import { ApiProperty } from "@nestjs/swagger/dist";
import { Transform, Type } from "class-transformer";
import { ArrayNotEmpty, IsArray, IsBoolean, IsInt, IsNotEmpty, IsOptional, IsString, IsUUID, MaxLength } from "class-validator";

export class CreateInsurerDiscountDto {
  @ApiProperty({ example: 'Festive Offer', description: 'Name of the discount' })
  @IsString()
  @MaxLength(255)
  name: string;

  @ApiProperty({ example: 'IA001', description: 'Insurer ID from IPL' })
  @IsString()
  iplInsurerId: string;

  @ApiProperty({ example: 'D001', description: 'Discount ID from insurer' })
  @IsString()
  insDiscountId: string;

  @ApiProperty({ example: 'IP001', description: 'Internal Product ID' })
  @IsString()
  internalProductId: string;

  @ApiProperty({ example: 'IPL001', description: 'IPL Product ID' })
  @IsString()
  iplProductId: string;

  @ApiProperty({ example: 'IA001', description: 'Insurer Addon ID' })
  @IsString()
  insurerAddonId: string;

  @ApiProperty({ example: 'PT001', description: 'Internal Policy Type ID' })
  @IsString()
  internalPolicyTypeId: string;

  @ApiProperty({ example: 'IPL_PT001', description: 'IPL Policy Type ID' })
  @IsString()
  iplPolicyTypeId: string;

  @ApiProperty({ example: true, description: 'Whether the discount is active' })
  @IsBoolean()
  active: boolean;

  

}



export class UpdateInsurerDiscountDto {
  @ApiProperty({ example: 'Festive Offer', description: 'Name of the discount' })
  @IsString()
  @IsOptional()
  @MaxLength(255)
  name: string;

  @ApiProperty({ example: 'IA001', description: 'Insurer ID from IPL' })
  @IsOptional()
  @IsString()
  iplInsurerId: string;

  @ApiProperty({ example: 'D001', description: 'Discount ID from insurer' })
  @IsOptional()
  @IsString()
  insDiscountId: string;

  @ApiProperty({ example: 'IP001', description: 'Internal Product ID' })
  @IsOptional()
  @IsString()
  internalProductId: string;

  @ApiProperty({ example: 'IPL001', description: 'IPL Product ID' })
  @IsOptional()
  @IsString()
  iplProductId: string;

  @ApiProperty({ example: 'IA001', description: 'Insurer Addon ID' })
  @IsOptional()
  @IsString()
  insurerAddonId: string;

  @ApiProperty({ example: 'PT001', description: 'Internal Policy Type ID' })
  @IsOptional()
  @IsString()
  internalPolicyTypeId: string;

  @ApiProperty({ example: 'IPL_PT001', description: 'IPL Policy Type ID' })
   @IsOptional()
  @IsString()
  iplPolicyTypeId: string;

  @ApiProperty({ example: true, description: 'Whether the discount is active' })
  @IsOptional()
  @IsBoolean()
  active: boolean;

}

export class ListDiscountDto {
  @ApiProperty({ example: 1, required: false, description: 'Page number for pagination' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  page: number =0;

  @ApiProperty({ example: 10, required: false, description: 'Number of items per page' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  limit: number = 0;
 @ApiProperty({ example: 'uuid-of-product', description: 'Product ID to map this coverage', required: false })
  @IsOptional()
  @IsUUID()
  productId: string;

  @ApiProperty({ example: 'uuid-of-policy-type', description: 'Policy type ID for mapping', required: false })
  @IsOptional()
  @IsUUID()
  policyTypeId: string;
  @ApiProperty({ example: 'createdAt', description: 'Sort by field', required: false })
  @IsOptional()
  @IsString()
  sortBy?: string = "createdAt";

  @ApiProperty({ example: 'desc', description: 'Sort order', required: false })
  @IsOptional()
  @IsString()
  sortOrder?: 'asc' | 'desc' = 'desc';

  @ApiProperty({ example: 'search text', description: 'Search term', required: false })
  @IsOptional()
  @IsString()
  searchTerm?: string;
  @ApiProperty({ example: true, description: 'Filter by active status', required: false })
  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  active?: boolean;
 @ApiProperty({ example: false, description: 'Dropdown flag', required: false })
  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  @IsBoolean()
  dropdown?: boolean;


}

export class DeleteDiscountDto {
  @ApiProperty({
    description: 'Array of discount IDs to delete',
    example: ['uuid-1', 'uuid-2', 'uuid-3'],
    type: [String],
  })
  @IsArray()
  @ArrayNotEmpty()
  @IsString({ each: true })
  @IsNotEmpty({ each: true })
  ids: string[];
}
