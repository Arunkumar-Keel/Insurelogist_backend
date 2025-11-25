import { PaginationDto } from '@app/shared/dtos/pagination.dto';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsString,
  IsNotEmpty,
  IsEnum,
  IsOptional,
  IsBoolean,
  IsNumber,
  Min,
  Max,
  IsArray,
} from 'class-validator';

export enum WorkflowDependencyType {
  prerequisite = 'prerequisite',
  conditional = 'conditional',
  parallel_join_all = 'parallel_join_all',
  parallel_join_any = 'parallel_join_any',
  event_wait = 'event_wait',
  webhook_callback = 'webhook_callback',
  approval_gate = 'approval_gate',
  data_ready = 'data_ready',
  sla_timeout = 'sla_timeout',
  error_gate = 'error_gate',
  manual_trigger = 'manual_trigger',
}

export class CreateWorkflowStepDependencyDto {
  @ApiProperty({ description: 'ID of the workflow step that has the dependency' })
  @IsString()
  @IsNotEmpty()
  stepId: string;

  @ApiProperty({ description: 'ID of the workflow step that this step depends on' })
  @IsString()
  @IsNotEmpty()
  dependsOnStepId: string;

  @ApiProperty({
    description: 'Type of dependency relationship',
    enum: WorkflowDependencyType,
  })
  @IsEnum(WorkflowDependencyType)
  @IsNotEmpty()
  dependencyType: WorkflowDependencyType;

  @ApiPropertyOptional({
    description: 'Condition expression for conditional dependencies',
    example: 'status === "approved"',
  })
  @IsString()
  @IsOptional()
  conditionExpression?: string;

  @ApiPropertyOptional({ description: 'Description of the dependency' })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiPropertyOptional({ description: 'Whether the dependency is active', default: true })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;

  @ApiPropertyOptional({ description: 'User who created the dependency' })
  @IsString()
  @IsOptional()
  createdBy?: string;
}

export class UpdateWorkflowStepDependencyDto {
  @ApiPropertyOptional({ description: 'ID of the workflow step that has the dependency' })
  @IsString()
  @IsOptional()
  stepId?: string;

  @ApiPropertyOptional({ description: 'ID of the workflow step that this step depends on' })
  @IsString()
  @IsOptional()
  dependsOnStepId?: string;

  @ApiPropertyOptional({
    description: 'Type of dependency relationship',
    enum: WorkflowDependencyType,
  })
  @IsEnum(WorkflowDependencyType)
  @IsOptional()
  dependencyType?: WorkflowDependencyType;

  @ApiPropertyOptional({ description: 'Condition expression for conditional dependencies' })
  @IsString()
  @IsOptional()
  conditionExpression?: string;

  @ApiPropertyOptional({ description: 'Description of the dependency' })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiPropertyOptional({ description: 'Whether the dependency is active' })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;

  @ApiPropertyOptional({ description: 'User who updated the dependency' })
  @IsString()
  @IsOptional()
  updatedBy?: string;
}

export class WorkflowStepDependencyFilterDto extends PaginationDto {
  @ApiPropertyOptional({ description: 'Filter by step ID' })
  @IsString()
  @IsOptional()
  stepId?: string;

  @ApiPropertyOptional({ description: 'Filter by depends on step ID' })
  @IsString()
  @IsOptional()
  dependsOnStepId?: string;

  @ApiPropertyOptional({
    description: 'Filter by dependency type',
    enum: WorkflowDependencyType,
  })
  @IsEnum(WorkflowDependencyType)
  @IsOptional()
  dependencyType?: WorkflowDependencyType;
}

export class DeleteWorkflowStepDependencyDto {
  @ApiProperty({ description: 'Array of dependency IDs to delete' })
  @IsArray()
  @IsString({ each: true })
  @IsNotEmpty()
  ids: string[];

  @ApiPropertyOptional({ description: 'User who deleted the dependencies' })
  @IsString()
  @IsOptional()
  deletedBy?: string;
}