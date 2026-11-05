export interface GeneralAddonsValue {
  iplAddonId: string;
  name: string;
  description: string;
  autoApply: boolean;
  mandatory: boolean;
  active: boolean;
  deleted: boolean;
  productId: string;
  policyTypeId: string;
  iplPolicyTypeId: string;
  fieldType?: string;
  options?: any[];
  sortOrder?: number;
  isPreviousPolicy?: boolean;
}
