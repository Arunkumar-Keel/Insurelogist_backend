
export interface FieldMapping {
  id:string;  
  fieldId: string;
  iRegistryId: string;
  apiCategoryId: string;
  mappingConfig?: Record<string, any>;
  externalFieldPath?: string;
  dataDirectionId: string;
  transformFnId?: string;
  version: string;
  isActive?: boolean;
  createdBy?:string;
  createdAt:Date;
  isDeleted?:boolean;
  isExternalOnlyField?:boolean;

  
}