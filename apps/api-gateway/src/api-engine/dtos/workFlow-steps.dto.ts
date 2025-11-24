import { IsString, IsEnum, IsInt, IsBoolean, IsOptional, IsObject, IsArray, Min } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { PaginationDto } from '@app/shared/dtos/pagination.dto';

export enum StepType {
  form = 'form',
  api_call = 'api_call',
  decision = 'decision',
  approval = 'approval',
  webhook = 'webhook',
}

export class CreateWorkflowStepDto {
  @ApiProperty({ description: 'Workflow dictionary ID' })
  @IsString()
  workflowDictionaryId: string;

  @ApiProperty({ description: 'Unique step code' })
  @IsString()
  stepCode: string;

  @ApiProperty({ description: 'Step name' })
  @IsString()
  stepName: string;

  @ApiProperty({ enum: StepType, description: 'Type of workflow step' })
  @IsEnum(StepType)
  stepType: StepType;

  @ApiProperty({ description: 'Order of step execution', minimum: 0 })
  @IsInt()
  @Min(0)
  stepOrder: number;

  @ApiPropertyOptional({ description: 'Whether step runs in parallel', default: false })
  @IsBoolean()
  @IsOptional()
  isParallel?: boolean;

  @ApiPropertyOptional({ description: 'Whether step is optional', default: false })
  @IsBoolean()
  @IsOptional()
  isOptional?: boolean;

  @ApiPropertyOptional({ description: 'Step configuration JSON' })
  @IsObject()
  @IsOptional()
  config?: Record<string, any>;

  @ApiPropertyOptional({ description: 'Schema ID for validation' })
  @IsString()
  @IsOptional()
  schemaId?: string;

  @ApiPropertyOptional({ description: 'Whether step is active', default: true })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;

  @ApiPropertyOptional({ description: 'User who created the step' })
  @IsString()
  @IsOptional()
  createdBy?: string;
}

export class UpdateWorkflowStepDto extends PartialType(CreateWorkflowStepDto) {
  @ApiPropertyOptional({ description: 'User who updated the step' })
  @IsString()
  @IsOptional()
  updatedBy?: string;
}

export class DeleteWorkflowStepDto {
  @ApiProperty({ description: 'Array of workflow step IDs to delete', type: [String] })
  @IsArray()
  @IsString({ each: true })
  ids: string[];

  @ApiPropertyOptional({ description: 'User who deleted the steps' })
  @IsString()
  @IsOptional()
  deletedBy?: string;
}

export class WorkflowStepFilterDto extends PaginationDto {
  @ApiPropertyOptional({ description: 'Filter by workflow dictionary ID' })
  @IsString()
  @IsOptional()
  workflowDictionaryId?: string;

  @ApiPropertyOptional({ description: 'Filter by step code' })
  @IsString()
  @IsOptional()
  stepCode?: string;

  @ApiPropertyOptional({ enum: StepType, description: 'Filter by step type' })
  @IsEnum(StepType)
  @IsOptional()
  stepType?: StepType;

  @ApiPropertyOptional({ description: 'Filter by step order' })
  @IsInt()
  @Type(() => Number)
  @IsOptional()
  stepOrder?: number;

  @ApiPropertyOptional({ description: 'Filter by parallel execution' })
  @IsBoolean()
  @Type(() => Boolean)
  @IsOptional()
  isParallel?: boolean;

  @ApiPropertyOptional({ description: 'Filter by optional flag' })
  @IsBoolean()
  @Type(() => Boolean)
  @IsOptional()
  isOptional?: boolean;

  @ApiPropertyOptional({ description: 'Filter by schema ID' })
  @IsString()
  @IsOptional()
  schemaId?: string;

  
}