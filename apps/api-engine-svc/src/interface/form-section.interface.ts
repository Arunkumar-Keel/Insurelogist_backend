export interface FormSection {
  id: string;
  name: string;
  displayLabel: string;
  description?: string;
  fieldKeys: string[];
  gProductId: string;
  isActive: boolean;
  isDeleted: boolean;
  createdBy?: string;
  updatedBy?: string;
  deletedBy?: string;
  createdAt: Date;
  updatedAt: Date;
  deletedAt?: Date;
}