

export interface FieldMapping {
  fieldId: string;
  iRegistryId: string;
  apiCategoryId: string;
  mappingConfig?: Record<string, any>;
  externalFieldPath?: string;
  dataDirectionId: string;
  transformFnId?: string;
  version: string;
  isActive?: boolean;
}

