export interface WorkflowDictionary {
  id: string;
  code: string;
  name: string;
  gProductId: string;
  gSubProductId?: string | null;
  iRegistryId: string;
  workflowCategoryId?: string | null;
  description?: string | null;
  version: string;
  effectiveFrom?: Date | string | null;
  effectiveTo?: Date | string | null;
  isActive: boolean;
  isDeleted: boolean;
  createdBy?: string | null;
  updatedBy?: string | null;
  deletedBy?: string | null;
  createdAt: Date | string;
  updatedAt: Date | string;
  deletedAt?: Date | string | null;
  gProductName?: string;
}
