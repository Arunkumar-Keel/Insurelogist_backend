
export class WorkflowBinding {
    id: string;
    workflowStepId: string;
    bindingType: string;
    bindingId: string;
    bindingConfig?: Record<string, any>;
    environment: string;
    isActive: boolean;
    createdBy: string;
    updatedBy: string;
    deletedBy: string;
    createdAt: Date;
    updatedAt: Date;
    deletedAt: Date;
    isDeleted: boolean;

}