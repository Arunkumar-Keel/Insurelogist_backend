import { PaginationDto } from '@app/shared/dtos/pagination.dto';
import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { IsString, IsOptional, IsBoolean, IsInt, MaxLength, Min, IsUUID, IsArray, ArrayNotEmpty, IsNotEmpty } from 'class-validator';

export class CreateInsurerAddonsDto {
  @ApiProperty({ example: 'uuid-insurer-id', description: 'Insurer unique ID' })
  @IsString()
  @MaxLength(100)
  gInsurerId: string;

  @ApiProperty({ example: 'uuid-addon-id', description: 'Global Addon unique ID' })
  @IsString()
  @MaxLength(100)
  gAddonId: string;

  @ApiProperty({ example: 'Personal Accident Cover', description: 'Name of the addon' })
  @IsString()
  @MaxLength(255)
  name: string;

  @ApiProperty({ example: 'PAC001', description: 'Insurer addon code' })
  @IsString()
  @MaxLength(100)
  code: string;

  @ApiProperty({ example: true, description: 'Whether the addon is active', required: false })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiProperty({ example: 'uuid-product-id', description: 'General product ID' })
  @IsString()
  @MaxLength(100)
  gProductId: string;

  @ApiPropertyOptional({ example: 'uuid-subproduct-id', description: 'General sub-product ID (optional)' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  gSubProductId?: string;

  @ApiPropertyOptional({ example: 'uuid-plan-variant-id', description: 'Insurer sub-product plan variant ID (optional)' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  iPlanVariantId?: string;

  @ApiProperty({ example: 'uuid-policy-id', description: 'General policy type ID' })
  @IsString()
  @MaxLength(100)
  gPolicyTypeId: string;

  @ApiPropertyOptional({ description: 'Insurer-specific addon config (e.g. benefitCode, valueMapping)', example: { benefitCode: 'CONSUM' } })
  @IsOptional()
  config?: Record<string, any>;

}

export class UpdateInsurerAddonsDto {
  @ApiProperty({ example: 'uuid-insurer-id', description: 'Insurer unique ID', required: false })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  gInsurerId?: string;

  @ApiProperty({ example: 'uuid-addon-id', description: 'Global Addon unique ID', required: false })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  gAddonId?: string;

  @ApiProperty({ example: 'Personal Accident Cover', description: 'Name of the addon', required: false })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  name?: string;

  @ApiProperty({ example: 'PAC001', description: 'Insurer addon code', required: false })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  code?: string;

  @ApiProperty({ example: true, description: 'Whether the addon is active', required: false })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiProperty({ example: 'uuid-product-id', description: 'General product ID', required: false })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  gProductId?: string;

  @ApiPropertyOptional({ example: 'uuid-subproduct-id', description: 'General sub-product ID (optional)' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  gSubProductId?: string;

  @ApiPropertyOptional({ example: 'uuid-plan-variant-id', description: 'Insurer sub-product plan variant ID (optional)' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  iPlanVariantId?: string;

  @ApiProperty({ example: 'uuid-policy-id', description: 'General policy type ID', required: false })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  gPolicyTypeId?: string;

  @ApiPropertyOptional({ description: 'Insurer-specific addon config (e.g. benefitCode, valueMapping)', example: { benefitCode: 'CONSUM' } })
  @IsOptional()
  config?: Record<string, any>;
}

export class ListInsurerAddonsDto extends PaginationDto {
  @ApiProperty({ example: 'HDFC', required: false, description: 'Filter by addon name' })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional({
    description: 'filter by general insurer',
  })
  @IsOptional()
  gInsurerId?: string;

  @ApiPropertyOptional({
    description: 'filter by general addon',
  })
  @IsOptional()
  gAddonId?: string;

  @ApiPropertyOptional({
    description: 'filter by general product',
  })
  @IsOptional()
   gProductId?: string;

  @ApiPropertyOptional({
    description: 'filter by sub-product',
  })
  @IsOptional()
   gSubProductId?: string;

  @ApiPropertyOptional({
    description: 'filter by insurer sub-product plan variant',
  })
  @IsOptional()
  iPlanVariantId?: string;

   @ApiPropertyOptional({
    description: 'filter by general policy',
  })
  @IsOptional()
    gPolicyTypeId?: string;

  @ApiPropertyOptional({
    description: 'workflow instance ID for dynamic addon sourcing rules',
  })
  @IsOptional()
  @IsString()
  workflowInstanceId?: string;
}
export class DeleteInsurerAddonDto {
  @ApiProperty({
    description: 'Array of Addon IDs to delete',
    example: ['uuid-1', 'uuid-2', 'uuid-3'],
    type: [String],
  })
  @IsArray()
  @ArrayNotEmpty()
  @IsString({ each: true })
  @IsNotEmpty({ each: true })
  ids: string[];
}