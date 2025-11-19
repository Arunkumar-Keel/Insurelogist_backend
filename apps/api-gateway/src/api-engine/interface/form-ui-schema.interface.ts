export interface FormUiSchema {
  id: string;
  blueprintId: string;
  version: string;
  uiSchema: any;
  isActive: boolean;
  isDeleted: boolean;
  createdBy?: string | null;
  updatedBy?: string | null;
  deletedBy?: string | null;
  createdAt: Date;
  updatedAt: Date;
  deletedAt?: Date | null;
}