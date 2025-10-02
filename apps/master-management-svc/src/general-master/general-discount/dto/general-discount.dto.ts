import { ApiProperty, PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsString, IsOptional, IsBoolean, IsInt, MaxLength, Min, IsNumber, IsUUID } from 'class-validator';

export class CreateGeneralDiscountDto {
 

  @ApiProperty({ example: 'Festive Offer', description: 'Name of the discount' })
  @IsString()
  @MaxLength(255)
  name: string;

  @ApiProperty({ example: 'Discount during festivals', description: 'Description of the discount', required: false })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  description?: string;

  @ApiProperty({ example: 1000.00, description: 'Maximum limit of the discount', required: false })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  maxLimit?: number;

  @ApiProperty({ example: false, description: 'Whether the discount is auto applied' })
  @IsBoolean()
  autoApply: boolean;

  @ApiProperty({ example: false, description: 'Whether the discount is mandatory' })
  @IsBoolean()
  mandatory: boolean;

  @ApiProperty({ example: true, description: 'Whether the discount is active' })
  @IsBoolean()
  active: boolean;
   @ApiProperty({ example: "f3e1c8b9-7d33-48c3-902c-7d79f9c8eabc" })
  @IsUUID()
  productId: string;

  @ApiProperty({ example: "d2a1c3f4-9c45-41aa-bd21-6b234ddc123f" })
  @IsUUID()
  policyTypeId: string;

  @ApiProperty({ example: "IPL-PT-10002" })
  @IsString()
  iplPolicyTypeId: string;

 
}


export class UpdateGeneralDiscountDto extends PartialType(CreateGeneralDiscountDto) {}

export class ListDiscountDto {
  @ApiProperty({ example: 1, required: false, description: 'Page number for pagination' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = 1;

  @ApiProperty({ example: 10, required: false, description: 'Number of items per page' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  limit: number = 10;
  
  @ApiProperty({ example: 'Festive Offer', required: false, description: 'Filter by discount name' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  name?: string;

  @ApiProperty({ example: 'Discount during festivals', required: false, description: 'Filter by description keyword' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  description?: string;

  @ApiProperty({ example: true, required: false, description: 'Filter by active status' })
  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  active?: boolean;

  @ApiProperty({ example: false, required: false, description: 'Filter by mandatory flag' })
  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  mandatory?: boolean;

  @ApiProperty({ example: true, required: false, description: 'Filter by auto apply flag' })
  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  autoApply?: boolean;
 
}

