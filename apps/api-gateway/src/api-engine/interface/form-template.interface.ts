export interface FormTemplate {
  id: string;
  blueprintId: string;
  uiSchemaId: string;
  sectionIds: string[];
  name: string;
  displayLabel: string;
  validationRules?: any;
  conditionalLogic?: any;
  version: string;
  isActive: boolean;
  isDeleted: boolean;
  createdBy?: string | null;
  updatedBy?: string | null;
  deletedBy?: string | null;
  createdAt: Date;
  updatedAt: Date;
  deletedAt?: Date | null;
}