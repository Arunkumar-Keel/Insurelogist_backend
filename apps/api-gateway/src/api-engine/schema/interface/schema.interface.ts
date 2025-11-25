

export interface SchemaBase {
  id?: string;
  name: string;
  gProductId:string;
  apiCategoryId?: string | null;
  schemaTypeId: string;
  version: string;
  jsonSchema:Record<string, any>;
  compatibilityModeId?: string;
  effectiveFrom: string | Date;
  effectiveTo?: string | Date | null;
  isActive?: boolean;
  isDeleted?: boolean;
  createdBy?: string | null;
  updatedBy?: string | null;
  deletedBy?: string | null;
  createdAt?: string | Date;
  updatedAt?: string | Date;
  deletedAt?: string | Date | null;
}
