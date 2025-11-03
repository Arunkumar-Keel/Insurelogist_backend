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


  @ApiPropertyOptional({
    example: true,
    description: 'Whether the insurer registry is active',
    default: true,
  })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class UpdateInsurerRegistryDto {
  @ApiProperty({
    example: 'insurer-registry-id-uuid',
    description: 'Unique ID of the insurer registry record',
  })
  @IsString()
  id: string;

  @ApiProperty({
    example: 'ec4628ee-27ba-4263-9c50-5500382a6dbd',
    description: 'Reference ID of insurer from base master data',
  })
  @IsString()
  gInsurerId: string;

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
    description: 'Filter by general insurer'
  })
  @IsOptional()
  @IsString()
  gInsurerId?: string;
}
