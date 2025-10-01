import { ApiProperty, PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsString, IsOptional, IsBoolean, IsInt, MaxLength, Min, IsUUID } from 'class-validator';

export class CreateAddonsDto {
  @ApiProperty({ example: 'HDFC Bank Finance', description: 'Name of the addon' })
  @IsString()
  @MaxLength(255)
  name: string;

  @ApiProperty({ example: 'Finance description', description: 'Description of the addon' })
  @IsString()
  description: string;

  @ApiProperty({ example: true, description: 'Whether this addon is auto applied' })
  @IsBoolean()
  autoApply: boolean;

  @ApiProperty({ example: false, description: 'Whether this addon is mandatory' })
  @IsBoolean()
  mandatory: boolean;

  @ApiProperty({ example: true, description: 'Whether the addon is active' })
  @IsOptional()
  @IsBoolean()
  active?: boolean;

  @ApiProperty({ example: 'uuid-of-product', description: 'ID of the product' })
  @IsUUID()
  productId: string;



  @ApiProperty({ example: 'uuid-of-addon', description: 'ID of the addon' })
  @IsUUID()
  addonId: string;

  @ApiProperty({ example: 'uuid-of-policy-type', description: 'ID of the policy type' })
  @IsUUID()
  policyTypeId: string;

  @ApiProperty({ example: 'ipl-policy-type-id', description: 'External policy type ID (IPL)' })
  @IsString()
  iplPolicyTypeId: string;
}

export class UpdateAddonsDto extends PartialType(CreateAddonsDto) { }

export class ListAddonsDto {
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

  @ApiProperty({ example: 'HDFC', required: false, description: 'Filter by addon name' })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiProperty({ example: true, required: false, description: 'Filter by active status' })
  @IsOptional()
  @IsBoolean()
  active?: boolean;
  @ApiProperty({ example: false, required: false, description: 'Filter by mandatory status' })
  @IsOptional()
  @IsBoolean()
  mandatory?: boolean;

  @ApiProperty({ example: 'uuid-of-product', required: false, description: 'Filter by product ID' })
  @IsOptional()
  @IsUUID()
  productId?: string;

  @ApiProperty({ example: 'uuid-of-addon', required: false, description: 'Filter by addon ID' })
  @IsOptional()
  @IsUUID()
  addonId?: string;

  @ApiProperty({ example: 'uuid-of-policy-type', required: false, description: 'Filter by policy type ID' })
  @IsOptional()
  @IsUUID()
  policyTypeId?: string;

  @ApiProperty({ example: 'ipl-policy-type-id', required: false, description: 'Filter by external policy type ID (IPL)' })
  @IsOptional()
  @IsString()
  iplPolicyTypeId?: string;

  @ApiProperty({ example: 'asc', required: false, enum: ['asc', 'desc'], description: 'Sort by created date' })
  @IsOptional()
  @IsString()
  sortOrder?: 'asc' | 'desc';
}

export class SearchAddonsDto {
  @ApiProperty({ example: 'Ins', description: 'Search term for addon' })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiProperty({ example: 1, description: 'Page number for pagination' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiProperty({ example: 10, description: 'Number of items per page' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  limit?: number = 10;
}
