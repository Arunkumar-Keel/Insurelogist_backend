
export interface FieldMapping {
  id:string;  
  fieldId?: string | null;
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
  gSubProductId?: string | null;
  iPlanVariantId?: string | null;
}