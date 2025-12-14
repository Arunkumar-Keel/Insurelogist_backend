export interface WorkflowStep {
  id: string;
  workflowDictionaryId: string;
  stepTypeId: string;
  stepCode: string;
  stepName: string;
  stepOrder: number;
  isParallel: boolean;
  isOptional: boolean;
  config: Record<string, any> | null;
  schemaId?: string | null;
  isActive: boolean;
  isDeleted: boolean;
  createdBy?: string | null;
  updatedBy?: string | null;
  deletedBy?: string | null;
  createdAt?: Date;
  updatedAt?: Date;
  deletedAt?: Date | null;


  
}
