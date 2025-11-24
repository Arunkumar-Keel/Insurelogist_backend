
export class WorkflowStepFieldMapping{
    id:string;
    workflowStepId:string;
    fieldId:string;
    externalField?:string;
    dataDirectionId:string;
    mappingConfig?:Record<string, any>;
    isActive:boolean;
    isDeleted:boolean;
    createdBy:string;
    updatedBy:string;
    deletedBy:string;
    createdAt:Date;
    updatedAt:Date;
    deletedAt:Date;
}