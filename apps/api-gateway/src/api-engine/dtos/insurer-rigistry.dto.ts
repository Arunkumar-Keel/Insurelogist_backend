import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsDateString,
  IsOptional,
  IsString,
  IsUUID,
  IsArray,
} from 'class-validator';
import { PaginationDto } from '@app/shared/dtos/pagination.dto';
import { IsDateStringOrTimestamp } from '@app/shared/validation/date.validator';

/**
 * DTO: CreateInsurerRegistryDto
 */
export class CreateInsurerRegistryDto {
  @ApiProperty({
    example: 'ec4628ee-27ba-4263-9c50-5500382a6dbd',
    description: 'Reference ID of insurer from base master data',
  })
  @IsUUID()
  gInsurerId: string;

  @ApiProperty({
    example: 'GEN',
    description: 'LOB (Line of Business) — LIFE / GENERAL (from KV)',
  })
  @IsString()
  gLobId: string;

  @ApiPropertyOptional({
    example: 'MOTOR',
    description: 'Product — e.g., Motor, Health',
  })
  @IsOptional()
  @IsString()
  gProductId?: string;

  @ApiPropertyOptional({
    example: 'TW',
    description: 'Sub Product — e.g., TW (Two Wheeler), FW (Four Wheeler)',
  })
  @IsOptional()
  @IsString()
  gSubProductId?: string;

  @ApiPropertyOptional({
    example: 'SUV',
    description: 'Vehicle Category — e.g., SUV / Sedan / Hatchback',
  })
  @IsOptional()
  @IsString()
  gVehicleCategoryId?: string;

  @ApiPropertyOptional({
    example: 'PROD',
    description: 'Environment — e.g., DEV / UAT / PROD',
  })
  @IsOptional()
  @IsString()
  environment?: string;

  @ApiPropertyOptional({
    example: 'pending',
    description: 'Integration Status — e.g., pending / success / failed',
  })
  @IsOptional()
  @IsString()
  integrationStatus?: string;

  @ApiPropertyOptional({
    example: '2025-11-01T10:20:30.000Z',
    description: 'Onboarding timestamp for registry',
  })
  @IsOptional()
  @IsDateString()
  onboardedAt?: string;

  @ApiPropertyOptional({
    example: 'Registered with Motor + TW policy',
    description: 'Additional notes or remarks',
  })
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiPropertyOptional({
    example: true,
    description: 'Whether the insurer registry is active',
    default: true,
  })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

/**
 * DTO: UpdateInsurerRegistryDto
 */
export class UpdateInsurerRegistryDto {
  @ApiProperty({
    example: 'b4a7eae1-6211-4f4b-8c8b-7c002dfc98fa',
    description: 'Unique ID of the insurer registry record to update',
  })
  @IsUUID()
  id: string;

  @ApiProperty({
    example: 'ec4628ee-27ba-4263-9c50-5500382a6dbd',
    description: 'Reference ID of insurer from base master data',
  })
  @IsString()
  gInsurerId: string;

  @ApiPropertyOptional({
    example: 'GEN',
    description: 'LOB (Line of Business) — LIFE / GENERAL (from KV)',
  })
  @IsOptional()
  @IsString()
  gLobId?: string;

  @ApiPropertyOptional({
    example: 'MOTOR',
    description: 'Product — e.g., Motor, Health',
  })
  @IsOptional()
  @IsString()
  gProductId?: string;

  @ApiPropertyOptional({
    example: 'TW',
    description: 'Sub Product — e.g., TW (Two Wheeler), FW (Four Wheeler)',
  })
  @IsOptional()
  @IsString()
  gSubProductId?: string;

  @ApiPropertyOptional({
    example: 'SUV',
    description: 'Vehicle Category — e.g., SUV / Sedan / Hatchback',
  })
  @IsOptional()
  @IsString()
  gVehicleCategoryId?: string;

  @ApiPropertyOptional({
    example: 'PROD',
    description: 'Environment — e.g., DEV / UAT / PROD',
  })
  @IsOptional()
  @IsString()
  environment?: string;

  @ApiPropertyOptional({
    example: 'pending',
    description: 'Integration Status — e.g., pending / success / failed',
  })
  @IsOptional()
  @IsString()
  integrationStatus?: string;

  @ApiPropertyOptional({
    example: '2025-11-01T10:20:30.000Z',
    description: 'Onboarding timestamp for registry',
  })
  @IsOptional()
  @IsDateString()
  onboardedAt?: string;

  @ApiPropertyOptional({
    example: 'Updated notes for registry',
    description: 'Additional notes or remarks',
  })
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiPropertyOptional({
    example: true,
    description: 'Whether active or not',
  })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({
    example: '2025-10-15T12:30:00Z',
    description: 'Timestamp of the last status check',
  })
  @IsOptional()
  @IsDateStringOrTimestamp()
  lastCheckedAt?: Date;
}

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
    description: 'Filter by General Insurer ID',
  })
  @IsOptional()
  @IsUUID()
  gInsurerId?: string;
}
