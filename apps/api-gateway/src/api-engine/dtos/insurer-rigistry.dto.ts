import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsEnum, IsOptional, IsString } from 'class-validator';
import { PaginationDto } from '@app/shared/dtos/pagination.dto';
import { IsDateStringOrTimestamp } from '@app/shared/validation/date.validator';
import { Environment, IntegrationStatus } from '@app/shared/enums/insurer-registry.enum';

export class CreateInsurerRegistryDto {
  @ApiProperty({
    example: 'ec4628ee-27ba-4263-9c50-5500382a6dbd',
    description: 'Reference ID of insurer from base master data',
  })
  @IsString()
  gInsurerId: string;

  @ApiProperty({
    example: Environment.DEV,
    enum: Environment,
    description: 'Environment type (DEV, PROD, or UAT)',
  })
  @IsEnum(Environment)
  environment: Environment;

  @ApiPropertyOptional({
    example: IntegrationStatus.PENDING,
    enum: IntegrationStatus,
    description: 'Integration status of the insurer',
    default: IntegrationStatus.PENDING,
  })
  @IsOptional()
  @IsEnum(IntegrationStatus)
  integrationStatus?: IntegrationStatus;

  @ApiPropertyOptional({
    example: 'Initial setup pending with integration team.',
    description: 'Additional notes or comments',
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
  active?: boolean;
}

export class UpdateInsurerRegistryDto {
  @ApiProperty({
    example: 'insurer-registry-id-uuid',
    description: 'Unique ID of the insurer registry record',
  })
  @IsString()
  id: string;

  @ApiPropertyOptional({
    example: IntegrationStatus.CONFIGURED,
    enum: IntegrationStatus,
    description: 'Updated integration status',
  })
  @IsOptional()
  @IsEnum(IntegrationStatus)
  integrationStatus?: IntegrationStatus;

  @ApiPropertyOptional({
    example: 'Integration successful and validated.',
    description: 'Updated notes or comments',
  })
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiPropertyOptional({
    example: '2025-10-15T10:00:00Z',
    description: 'Timestamp when onboarding completed',
  })
  @IsOptional()
  @IsDateStringOrTimestamp()
  onboardedAt?: Date;

  @ApiPropertyOptional({
    example: true,
    description: 'Whether active or not',
  })
  @IsOptional()
  @IsBoolean()
  active?: boolean;

  @ApiPropertyOptional({
    example: 'john.doe',
    description: 'Username or ID of the user who last updated the record',
  })
  @IsOptional()
  @IsString()
  updatedBy?: string;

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
  @IsString({ each: true })
  ids: string[];

  @ApiProperty({
    example: 'admin.user',
    description: 'Username or ID of the person deleting these records',
  })
  @IsString()
  deletedBy: string;
}

export class ListInsurerRegistryDto extends PaginationDto {
  @ApiPropertyOptional({
    example: Environment.PROD,
    enum: Environment,
    description: 'Filter by environment (DEV, PROD, UAT)',
  })
  @IsOptional()
  @IsEnum(Environment)
  environment?: Environment;

  @ApiPropertyOptional({
    example: IntegrationStatus.CONFIGURED,
    enum: IntegrationStatus,
    description: 'Filter by integration status',
  })
  @IsOptional()
  @IsEnum(IntegrationStatus)
  integrationStatus?: IntegrationStatus;
}
