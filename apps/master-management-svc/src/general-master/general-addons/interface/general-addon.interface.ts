export interface GeneralAddon {
  id: string;
  name: string;
  description?: string;
  autoApply: boolean;
  mandatory: boolean;
  isActive: boolean;
  isDeleted: boolean;
  createdBy?: string;
  updatedBy?: string;
  deletedBy?: string;
  createdAt: Date;
  updatedAt: Date;
  deletedAt?: Date;
  isPreviousPolicy?: boolean;
  sortOrder?: number;
}

export interface GeneralProductAddonMap {
  id: string;
  productId: string;
  addonId: string;
  policyTypeId: string;
  isActive: boolean;
  isDeleted: boolean;
  createdBy?: string;
  updatedBy?: string;
  deletedBy?: string;
  createdAt: Date;
  updatedAt: Date;
  deletedAt?: Date;
}
