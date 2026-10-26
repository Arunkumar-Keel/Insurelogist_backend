export interface GeneralAddon {
  id: string;
  name: string;
  description?: string | null;
  autoApply: boolean;
  mandatory: boolean;
  isActive: boolean;
  isDeleted?: boolean;
  createdBy?: string | null;
  updatedBy?: string | null;
  createdAt?: Date | string;
  updatedAt?: Date | string;
  isPreviousPolicy?: boolean;
  sortOrder?: number;
}

export interface GeneralProductAddonMap {
  id: string;
  productId: string;
  addonId: string;
  policyTypeId: string;
  isDeleted?: boolean;
  createdBy?: string | null;
  updatedBy?: string | null;
  createdAt?: Date | string;
  updatedAt?: Date | string;
}