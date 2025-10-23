export interface InsurerAddonsValue {
  id: string;
  gInsurerId: string;
  gAddonId: string;
  name: string;
  code: string;
  isActive?: boolean;
  isDeleted?: boolean;
  createdBy?: string;
  updatedBy?: string;
  deletedBy?: string;
  createdAt: Date;
  updatedAt: Date;
  deletedAt?: Date;
}