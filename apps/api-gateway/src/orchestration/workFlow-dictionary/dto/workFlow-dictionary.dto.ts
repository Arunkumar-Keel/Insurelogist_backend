import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { PaginationDto } from '@app/shared/dtos/pagination.dto';
import {
  IsString,
  IsOptional,
  IsBoolean,
  IsDateString,
  IsUUID,
  IsArray,
  ArrayNotEmpty,
} from 'class-validator';
import { Type } from 'class-transformer';

export class CreateWorkflowDictionaryDto {
  @ApiProperty({ description: 'Workflow code' })
  @IsString()
  code: string;

  @ApiProperty({ description: 'Workflow name' })
  @IsString()
  name: string;

  @ApiProperty({ description: 'Product ID (UUID)' })
  @IsUUID()
  gProductId: string;

  @ApiProperty({ description: 'Sub Product ID (UUID)' })
  @IsOptional()
  @IsUUID()
  gSubProductId: string

  @ApiProperty({ description: 'Registry ID (UUID)' })
  @IsString()
  iRegistryId: string;

  @ApiPropertyOptional({ description: 'Workflow category ID (UUID)' })
  @IsOptional()
  @IsString()
  workflowCategoryId?: string;

  @ApiPropertyOptional({ description: 'Workflow description' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ description: 'Version of the workflow' })
  @IsString()
  version: string;

  @ApiPropertyOptional({ description: 'Effective from date (ISO format)' })
  @IsOptional()
  @IsDateString()
  effectiveFrom?: string;

  @ApiPropertyOptional({ description: 'Effective to date (ISO format)' })
  @IsOptional()
  @IsDateString()
  effectiveTo?: string;

  @ApiPropertyOptional({ description: 'Active status', default: true })
  @IsOptional()
  @IsBoolean()
  @Type(() => Boolean)
  isActive?: boolean;
}

export class UpdateWorkflowDictionaryDto {
  @ApiPropertyOptional({ description: 'Workflow code' })
  @IsOptional()
  @IsString()
  code?: string;

  @ApiPropertyOptional({ description: 'Workflow name' })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional({ description: 'Product ID (UUID)' })
  @IsOptional()
  @IsUUID()
  gProductId?: string;

  @ApiPropertyOptional({ description: 'Sub Product ID (UUID)' })
  @IsOptional()
  @IsUUID()
  gSubProductId: string;

  @ApiPropertyOptional({ description: 'Registry ID (UUID)' })
  @IsOptional()
  @IsUUID()
  iRegistryId?: string;

  @ApiPropertyOptional({ description: 'Workflow category ID (UUID)' })
  @IsOptional()
  @IsString()
  workflowCategoryId?: string;

  @ApiPropertyOptional({ description: 'Workflow description' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ description: 'Version of the workflow' })
  @IsOptional()
  @IsString()
  version?: string;

  @ApiPropertyOptional({ description: 'Effective from date (ISO format)' })
  @IsOptional()
  @IsDateString()
  effectiveFrom?: string;

  @ApiPropertyOptional({ description: 'Effective to date (ISO format)' })
  @IsOptional()
  @IsDateString()
  effectiveTo?: string;

  @ApiPropertyOptional({ description: 'Active status' })
  @IsOptional()
  @IsBoolean()
  @Type(() => Boolean)
  isActive?: boolean;
}

export class WorkflowDictionaryFilterDto extends PaginationDto {
  @ApiPropertyOptional({ description: 'Filter by workflow code' })
  @IsOptional()
  @IsString()
  code?: string;

  @ApiPropertyOptional({ description: 'Filter by product ID (UUID)' })
  @IsOptional()
  @IsUUID()
  gProductId?: string;

  @ApiPropertyOptional({ description: 'Filter by sub product ID (UUID)' })
  @IsOptional()
  @IsUUID()
  gSubProductId: string

  @ApiPropertyOptional({ description: 'Filter by registry ID (UUID)' })
  @IsOptional()
  @IsUUID()
  iRegistryId?: string;

  @ApiPropertyOptional({ description: 'Filter by workflow category ID (UUID)' })
  @IsOptional()
  @IsUUID()
  workflowCategoryId?: string;



  @ApiPropertyOptional({ description: 'Filter by version' })
  @IsOptional()
  @IsString()
  version?: string;
}


export class DeleteWorkFlowDictionary {
  @ApiProperty({ description: 'Array of IDs to delete', type: [String] })
  @IsArray()
  @ArrayNotEmpty()
  @IsString({ each: true })
  ids: string[];
}