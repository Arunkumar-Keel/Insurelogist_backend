export interface InsurerKeyValueCategory {
  id: string;
  gInsurerId?: string;
  categoryName: string;
  description?: string;
  isActive: boolean;
  isDeleted: boolean;
  createdBy?: string;
  updatedBy?: string;
  deletedBy?: string;
  createdAt: Date;
  updatedAt: Date;
  deletedAt?: Date;
}