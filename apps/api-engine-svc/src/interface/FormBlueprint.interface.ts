export interface FormBlueprintInterface {
  id: string;
  gProductId: string;
  apiCategoryId: string;
  version: string;
  jsonSchema: Record<string, any>;
  effectiveFrom: string;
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
