
export class CreateWorkflowDictionaryDto {
  code: string;
  name: string;
  gProductId: string;
  iRegistryId: string;
  workflowCategoryId?: string;
  description?: string;
  version: string;
  effectiveFrom?: string;
  effectiveTo?: string;
  isActive?: boolean;
  createdBy?: string;
}

export class UpdateWorkflowDictionaryDto {
  code?: string;
  name?: string;
  gProductId?: string;
  iRegistryId?: string;
  workflowCategoryId?: string;
  description?: string;
  version?: string;
  effectiveFrom?: string;
  effectiveTo?: string;
  isActive?: boolean;
  updatedBy?: string;
}

export class WorkflowDictionaryFilterDto {
  page?: number;
  limit?: number;
  code?: string;
  gProductId?: string;
  iRegistryId?: string;
  workflowCategoryId?: string;
  version?: string;
  isDeleted?: boolean;
}

export class DeleteWorkflowDictionaryDto {
  ids: string[];
  deletedBy?: string;
}

export class WorkflowDictionaryDto {
  id: string;
  code: string;
  name: string;
  gProductId: string;
  iRegistryId: string;
  workflowCategoryId?: string;
  description?: string;
  version: string;
  effectiveFrom?: string;
  effectiveTo?: string;
  isActive: boolean;
  isDeleted: boolean;
  createdBy?: string;
  updatedBy?: string;
  deletedBy?: string;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string;
}

export class ListWorkflowDictionariesResponse {
  workflow_dictionaries: WorkflowDictionaryDto[];
  total_count: number;
  page: number;
  page_size: number;
}

export class DeleteWorkflowDictionariesPlainResponse {
  success: boolean;
  deletedCount: number;
  failedIds: string[];
}