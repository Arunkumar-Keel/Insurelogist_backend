export interface FormSection {
  id: string;
  name: string;
  displayLabel: string;
  description?: string | null;
  fieldKeys: string[];
  gProductId: string;
  isActive: boolean;
  isDeleted: boolean;
  createdBy?: string | null;
  updatedBy?: string | null;
  deletedBy?: string | null;
  createdAt: Date;
  updatedAt: Date;
  deletedAt?: Date | null;
}