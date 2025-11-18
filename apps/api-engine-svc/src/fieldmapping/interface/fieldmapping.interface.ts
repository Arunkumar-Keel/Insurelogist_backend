import { DataDirection } from "@app/shared/enums/api-engine-svc.enums";

export interface FieldMapping {
  id:string;  
  fieldId: string;
  iRegistryId: string;
  apiCategoryId: string;
  mappingConfig?: Record<string, any>;
  externalFieldPath?: string;
  dataDirection: DataDirection;
  transformFnId?: string;
  version: string;
  isActive?: boolean;
  createdBy?:string;
  createdAt:Date
}