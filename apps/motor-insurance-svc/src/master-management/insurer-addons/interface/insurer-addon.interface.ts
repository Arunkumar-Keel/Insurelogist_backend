export interface InsurerAddon {
  id: string;
  name: string;
  gInsurerId:string;
  gAddonId:string;
  code: string ;
  config?: Record<string, any> | null;
  createdBy?: string | null;
  updatedBy?: string | null;
  createdAt?: Date | string;
  updatedAt?: Date | string;
  isActive?:boolean;
  isDeleted?:boolean;
}

export interface InsurerProductAddonMap {
  id: string;
  gProductId: string;
  gSubProductId?: string | null;
  gPolicyTypeId: string;
  iAddonId: string;
  iPlanVariantId?: string | null;
  config?: Record<string, any> | null;
  isActive?: boolean;
  isDeleted?: boolean;
  createdBy?: string | null;
  updatedBy?: string | null;
  createdAt?: Date | string;
  updatedAt?: Date | string;
}