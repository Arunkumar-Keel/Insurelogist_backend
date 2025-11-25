import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsBoolean,
  IsNumber,
  IsEnum,
  IsArray,
  ArrayNotEmpty,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { PaginationDto } from '@app/shared/dtos/pagination.dto';

export enum Environment {
  DEV = 'DEV',
  UAT = 'UAT',
  PROD = 'PROD',
}

export class CreateFormBindingDto {
  @ApiProperty({ description: 'Template ID' })
  @IsString()
  @IsNotEmpty()
  templateId: string;

  @ApiProperty({ description: 'Workflow step ID' })
  @IsString()
  @IsNotEmpty()
  workflowStepId: string;

  @ApiProperty({ description: 'Insurer registry ID' })
  @IsString()
  @IsNotEmpty()
  iRegistryId: string;

  @ApiProperty({ description: 'Environment', enum: Environment })
  @IsEnum(Environment)
  @IsNotEmpty()
  environment: Environment;

  @ApiProperty({ description: 'Binding key' })
  @IsString()
  @IsNotEmpty()
  bindingKey: string;

  @ApiPropertyOptional({ description: 'Active status', default: true })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;

  @ApiPropertyOptional({ description: 'Creator user ID' })
  @IsString()
  @IsOptional()
  createdBy?: string;
}

export class UpdateFormBindingDto {
  @ApiPropertyOptional({ description: 'Template ID' })
  @IsString()
  @IsOptional()
  templateId?: string;

  @ApiPropertyOptional({ description: 'Workflow step ID' })
  @IsString()
  @IsOptional()
  workflowStepId?: string;

  @ApiPropertyOptional({ description: 'Insurer registry ID' })
  @IsString()
  @IsOptional()
  iRegistryId?: string;

  @ApiPropertyOptional({ description: 'Environment', enum: Environment })
  @IsEnum(Environment)
  @IsOptional()
  environment?: Environment;

  @ApiPropertyOptional({ description: 'Binding key' })
  @IsString()
  @IsOptional()
  bindingKey?: string;

  @ApiPropertyOptional({ description: 'Active status' })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;

  @ApiPropertyOptional({ description: 'Updater user ID' })
  @IsString()
  @IsOptional()
  updatedBy?: string;
}

export class ListFormBindingDto extends PaginationDto {

  @ApiPropertyOptional({ description: 'Filter by template ID' })
  @IsString()
  @IsOptional()
  templateId?: string;

  @ApiPropertyOptional({ description: 'Filter by workflow step ID' })
  @IsString()
  @IsOptional()
  workflowStepId?: string;

  @ApiPropertyOptional({ description: 'Filter by insurer registry ID' })
  @IsString()
  @IsOptional()
  iRegistryId?: string;

  @ApiPropertyOptional({ description: 'Filter by environment', enum: Environment })
  @IsEnum(Environment)
  @IsOptional()
  environment?: Environment;

  @ApiPropertyOptional({ description: 'Filter by binding key' })
  @IsString()
  @IsOptional()
  bindingKey?: string;
}

export class DeleteFormBindingDto {
  @ApiProperty({ description: 'Array of IDs to delete', type: [String] })
  @IsArray()
  @ArrayNotEmpty()
  @IsString({ each: true })
  ids: string[];
}
