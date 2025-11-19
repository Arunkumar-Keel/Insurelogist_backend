import { Environment } from "../dtos/form-binding.dto";

export interface FormBinding {
  id: string;
  templateId: string;
  workflowStepId: string;
  iRegistryId: string;
  environment: Environment;
  bindingKey: string;
  isActive: boolean;
  isDeleted: boolean;
  createdBy: string | null;
  updatedBy: string | null;
  deletedBy: string | null;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
}