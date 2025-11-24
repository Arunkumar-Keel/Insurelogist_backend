
export class WorkflowBinding {
    id: string;
    workflowStepId: string;
    bindingTypeId: string;
    bindingId: string;
    bindingConfig?: Record<string, any>;
    environmentId: string;
    isActive: boolean;
    createdBy: string;
    updatedBy: string;
    deletedBy: string;
    createdAt: Date;
    updatedAt: Date;
    deletedAt: Date;
    isDeleted: boolean;

}