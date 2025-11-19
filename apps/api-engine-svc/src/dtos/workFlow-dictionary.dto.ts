
import { PaginationDto } from '@app/shared/dtos/pagination.dto';
import { IsString, IsOptional, IsBoolean, IsDateString, IsUUID } from 'class-validator';

export class CreateWorkflowDictionaryDto {
  @IsString()
  code: string;

  @IsString()
  name: string;

  @IsUUID()
  gProductId: string;

  @IsUUID()
  iRegistryId: string;

  @IsOptional()
  @IsUUID()
  workflowCategoryId?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsString()
  version: string;

  @IsOptional()
  @IsDateString()
  effectiveFrom?: string;

  @IsOptional()
  @IsDateString()
  effectiveTo?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsString()
  createdBy?: string;
}


export class UpdateWorkflowDictionaryDto {
  @IsOptional()
  @IsString()
  code?: string;

  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsUUID()
  gProductId?: string;

  @IsOptional()
  @IsUUID()
  iRegistryId?: string;

  @IsOptional()
  @IsUUID()
  workflowCategoryId?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  version?: string;

  @IsOptional()
  @IsDateString()
  effectiveFrom?: string;

  @IsOptional()
  @IsDateString()
  effectiveTo?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsString()
  updatedBy?: string;
}

export class WorkflowDictionaryFilterDto extends PaginationDto {
  @IsOptional()
  @IsString()
  code?: string;

  @IsOptional()
  @IsUUID()
  gProductId?: string;

  @IsOptional()
  @IsUUID()
  iRegistryId?: string;

  @IsOptional()
  @IsUUID()
  workflowCategoryId?: string;

  @IsOptional()
  @IsString()
  version?: string;

  @IsOptional()
  @IsBoolean()
  isDeleted?: boolean;
}