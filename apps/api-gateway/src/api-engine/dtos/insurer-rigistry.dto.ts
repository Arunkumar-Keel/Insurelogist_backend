import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsDateString,
  IsOptional,
  IsString,
  IsUUID,
  IsArray,
  ValidateNested,
  ArrayMinSize,
} from 'class-validator';
import { Type } from 'class-transformer';
import { PaginationDto } from '@app/shared/dtos/pagination.dto';
import { IsDateStringOrTimestamp } from '@app/shared/validation/date.validator';

/**
 * DTO for Product Configuration with Environment
 */
export class ProductEnvironmentDto {
  @ApiPropertyOptional({
    example: 'ENV_PROD',
    description: 'Environment ID from key-value store',
  })
  @IsOptional()
  @IsString()
  environmentId?: string;

  @ApiPropertyOptional({
    example: 'STATUS_ACTIVE',
    description: 'Integration Status ID from key-value store',
  })
  @IsOptional()
  @IsString()
  integrationStatusId?: string;

  @ApiPropertyOptional({
    example: '2025-11-01T10:20:30.000Z',
    description: 'Onboarding timestamp',
  })
  @IsOptional()
  @IsDateString()
  onboardedAt?: string;

  @ApiPropertyOptional({
    example: 'Initial setup completed',
    description: 'Notes for this environment configuration',
  })
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiProperty({
    example: true,
    description: 'Whether this environment config is active',
    default: true,
  })
  @IsBoolean()
  isActive: boolean;
}

export class ProductConfigDto {
  @ApiProperty({
    example: 'LOB_GENERAL',
    description: 'Line of Business ID from key-value store',
  })
  @IsString()
  gLobId: string;

  @ApiProperty({
    example: 'PRODUCT_MOTOR',
    description: 'Product ID from key-value store',
  })
  @IsString()
  gProductId: string;

  @ApiPropertyOptional({
    example: 'TW',
    description: 'Sub Product ID (e.g., TW, FW)',
  })
  @IsOptional()
  @IsString()
  gSubProductId?: string;

  @ApiPropertyOptional({
    example: 'VEHICLE_SUV',
    description: 'Vehicle Category ID from key-value store',
  })
  @IsOptional()
  @IsString()
  gVehicleCategoryId?: string;

  @ApiProperty({
    example: true,
    description: 'Whether this product config is active',
    default: true,
  })
  @IsBoolean()
  isActive: boolean;

  @ApiPropertyOptional({
    type: [ProductEnvironmentDto],
    description: 'Array of environment configurations for this product',
    example: [
      {
        environmentId: 'ENV_PROD',
        integrationStatusId: 'STATUS_ACTIVE',
        onboardedAt: '2025-11-01T10:20:30.000Z',
        notes: 'Production environment setup',
        isActive: true,
      },
      {
        environmentId: 'ENV_UAT',
        integrationStatusId: 'STATUS_PENDING',
        isActive: true,
      },
    ],
  })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ProductEnvironmentDto)
  environments?: ProductEnvironmentDto[];
}

/**
 * DTO: CreateInsurerRegistryDto
 */
export class CreateInsurerRegistryDto {
  @ApiProperty({
    example: 'INSURER_HDFC',
    description: 'Insurer ID from key-value store',
  })
  @IsString()
  gInsurerId: string;

  @ApiProperty({
    type: [ProductConfigDto],
    description: 'Array of product configurations with environments',
    example: [
      {
        gLobId: 'LOB_GENERAL',
        gProductId: 'PRODUCT_MOTOR',
        gSubProductId: 'TW',
        gVehicleCategoryId: 'VEHICLE_SUV',
        isActive: true,
        environments: [
          {
            environmentId: 'ENV_PROD',
            integrationStatusId: 'STATUS_ACTIVE',
            onboardedAt: '2025-11-01T10:20:30.000Z',
            notes: 'Production ready',
            isActive: true,
          },
        ],
      },
      {
        gLobId: 'LOB_HEALTH',
        gProductId: 'PRODUCT_HEALTH',
        isActive: true,
        environments: [
          {
            environmentId: 'ENV_UAT',
            integrationStatusId: 'STATUS_PENDING',
            notes: 'Testing phase',
            isActive: true,
          },
        ],
      },
    ],
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ProductConfigDto)
  @ArrayMinSize(1, { message: 'At least one product configuration is required' })
  products: ProductConfigDto[];

  @ApiPropertyOptional({
    example: true,
    description: 'Whether the insurer registry is active',
    default: true,
  })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({
    example: '2025-12-18T10:00:00.000Z',
    description: 'Last checked timestamp',
  })
  @IsOptional()
  @IsDateString()
  lastCheckedAt?: string;
}

/**
 * DTO: UpdateInsurerRegistryDto
 */
export class UpdateInsurerRegistryDto {
  @ApiProperty({
    example: 'b4a7eae1-6211-4f4b-8c8b-7c002dfc98fa',
    description: 'ID of the insurer registry to update',
  })
  @IsUUID()
  id: string;

  @ApiPropertyOptional({
    example: 'INSURER_HDFC',
    description: 'Insurer ID from key-value store',
  })
  @IsOptional()
  @IsString()
  gInsurerId?: string;

  @ApiPropertyOptional({
    type: [ProductConfigDto],
    description: 'Array of product configurations to update/add',
  })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ProductConfigDto)
  products?: ProductConfigDto[];

  @ApiPropertyOptional({
    example: true,
    description: 'Whether active or not',
  })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({
    example: '2025-12-18T12:30:00Z',
    description: 'Last checked timestamp',
  })
  @IsOptional()
  @IsDateStringOrTimestamp()
  lastCheckedAt?: Date;
}

/**
 * DTO: DeleteInsurerRegistryDto
 */
export class DeleteInsurerRegistryDto {
  @ApiProperty({
    example: ['uuid-1', 'uuid-2'],
    description: 'List of Insurer Registry IDs to delete',
  })
  @IsArray()
  @IsString({ each: true })
  ids: string[];
}

/**
 * DTO: ListInsurerRegistryDto
 */
export class ListInsurerRegistryDto extends PaginationDto {
  @ApiPropertyOptional({
    description: 'Filter by Insurer ID',
  })
  @IsOptional()
  @IsString()
  gInsurerId?: string;

  @ApiPropertyOptional({
    description: 'Filter by LOB ID',
  })
  @IsOptional()
  @IsString()
  gLobId?: string;

  @ApiPropertyOptional({
    description: 'Filter by Product ID',
  })
  @IsOptional()
  @IsString()
  gProductId?: string;
}