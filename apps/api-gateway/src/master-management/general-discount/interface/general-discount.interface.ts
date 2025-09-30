export interface DiscountValue {
  id: string;
  iplDiscountId: string;
  name: string;
  description?: string;  
  maxLimit?: number;     
  autoApply: boolean;
  mandatory: boolean;
  active: boolean;
  deleted: boolean;
  createdBy?: string;
  updatedBy?: string;
  createdAt: Date;
  updatedAt: Date;

}
