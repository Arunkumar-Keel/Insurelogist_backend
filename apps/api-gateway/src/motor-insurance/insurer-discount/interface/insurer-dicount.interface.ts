export interface InsurerDiscountValue {
  id: string;
  iplInsurerId:string;
  iplDiscountId: string;
  name: string;
  insDiscountId?: string;  
  deleted: boolean;
  createdBy?: string;
  updatedBy?: string;
  createdAt: Date;
  updatedAt: Date;
  internalProductId: string;
  iplProductId: string;
  insurerAddonId: string;
  internalPolicyTypeId: string;
  iplPolicyTypeId:string;

}
