import { PaginationDto } from "@app/shared/dtos/pagination.dto";
import { PartialType } from "@nestjs/mapped-types";

export class CreateWorkflowStepFieldMappingDto {
    workflowStepId: string;
    fieldId: string;
    externalField?: string;
    dataDirectionId:string;
    mappingConfig?: Record<string, any>;
    isActive?: boolean;
}

export class UpdateWorkflowStepFieldMappingDto extends PartialType(CreateWorkflowStepFieldMappingDto){}


export class ListWorkflowStepFieldMappingDto extends PaginationDto {
  
    workflowStepId?: string;
    fieldId?: string;
    dataDirectionId?:string;


}
