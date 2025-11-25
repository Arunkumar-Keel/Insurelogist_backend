import { PaginationDto } from "@app/shared/dtos/pagination.dto";

export class CreateWorkflowBindingDto {
  workflowStepId: string;
  bindingTypeId: string;
  bindingId: string;
  bindingConfig?: Record<string, any>;
  environmentId: string;
  isActive?: boolean;
}

export class UpdateWorkflowBindingDto {
  workflowStepId?: string;
  bindingTypeId?: string;
  bindingId?: string;
  bindingConfig?: Record<string, any>;
  environmentId?: string;
  isActive?: boolean;
}

export class ListWorkflowBindingDto extends PaginationDto{
  workflowStepId?: string; 
  bindingId?: string;
  bindingTypeId?:string;
  environmentId?:string;
}