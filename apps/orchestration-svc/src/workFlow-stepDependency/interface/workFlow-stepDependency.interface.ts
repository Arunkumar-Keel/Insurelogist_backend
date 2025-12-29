export interface WorkflowStepDependency {
  id: string;
  stepId: string;
  dependsOnStepId: string;
  dependencyTypeId: string;
  conditionExpression?: string | null;
  description?: string | null;
  isActive: boolean;
  isDeleted: boolean;
  createdAt?: Date;
  updatedAt?: Date;
  deletedAt?: Date;
  createdBy?: string | null;
  updatedBy?: string | null;
  deletedBy?: string | null;
}

export interface WorkflowStepDependencyWithRelations
  extends WorkflowStepDependency {
  step?: {
    id: string;
    isDeleted: boolean;
  };
  dependsOnStep?: {
    id: string;
    isDeleted: boolean;
  };
  dependencyType?: {
    id: string;
    isDeleted: boolean;
  };
}

