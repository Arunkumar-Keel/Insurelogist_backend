export interface InsurerAddonsValue {
  id: string;
  gInsurerId: string;
  gAddonId: string;
  name: string;
  code: string;
  gPolicyTypeId: string;
  gProductId: string;
  gSubProductId?: string | null;
  iPlanVariantId?: string | null;
  config?: Record<string, any> | string | null;
  isActive?: boolean;
  isDeleted?: boolean;
  createdBy?: string;
  updatedBy?: string;
  deletedBy?: string;
  createdAt: Date;
  updatedAt: Date;
  deletedAt?: Date;
}