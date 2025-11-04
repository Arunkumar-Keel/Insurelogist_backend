

export enum DataDirection {
  REQUEST = "request",
  RESPONSE = "response",
  BOTH = "both",
}

export interface FieldMapping {
  fieldId: string;
  iRegistryId: string;
  apiCategoryId: string;
  mappingConfig?: Record<string, any>;
  externalFieldPath?: string;
  dataDirection: DataDirection;
  transformFnId?: string;
  version: string;
  isActive?: boolean;
}
