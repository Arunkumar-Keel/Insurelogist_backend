import { PaginationDto } from "@app/shared/dtos/pagination.dto";

export class CreateWorkflowBindingDto {
  workflowStepId: string;
  bindingType: string;
  bindingId: string;
  bindingConfig?: Record<string, any>;
  environment: string;
  isActive?: boolean;
}

export class UpdateWorkflowBindingDto {
  workflowStepId?: string;
  bindingType?: string;
  bindingId?: string;
  bindingConfig?: Record<string, any>;
  environment?: string;
  isActive?: boolean;
}

export class ListWorkflowBindingDto extends PaginationDto{
  workflowStepId?: string; 
  bindingId?: string;
}