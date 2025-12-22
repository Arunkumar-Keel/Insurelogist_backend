import { OrchestrationKeyValueStore } from "../../orchestration-key-value-store/interface/orchestration-key-value-store.interface";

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
    bindingType:OrchestrationKeyValueStore;

}


export interface WorkflowStep {
  id: string;
  workflowId: string;       // Parent workflow reference (optional if you don’t use it)
  name: string;             // Step name (e.g., "VALIDATION", "TRANSFORM")
  description?: string;     // Optional description
  order?: number;           // Sequence order
  isActive: boolean;        // Step enabled/disabled
  isDeleted: boolean;       // Soft delete flag

  createdAt?: Date;
  updatedAt?: Date;
  createdBy?: string;
  updatedBy?: string;
}
