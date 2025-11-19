export enum Environment {
  dev = 'dev',
  uat = 'uat',
  prod = 'prod',
}

export class CreateFormBindingDto {
  templateId: string;
  workflowStepId: string;
  iRegistryId: string;
  environment: Environment;
  bindingKey: string;
  isActive?: boolean;
  createdBy?: string;
}

export class UpdateFormBindingDto {
  templateId?: string;
  workflowStepId?: string;
  iRegistryId?: string;
  environment?: Environment;
  bindingKey?: string;
  isActive?: boolean;
  updatedBy?: string;
}

export class DeleteFormBindingDto {
  ids: string[];
}
