export interface DiscountValue {
  id: string;
  name: string;
  description?: string;
  maxLimit?: number;
  autoApply: boolean;
  mandatory: boolean;
  isActive: boolean;
  isDeleted: boolean;
  createdBy?: string;
  updatedBy?: string;
  createdAt: Date;
  updatedAt: Date;
  productId: string;
  policyTypeId: string;
  isPreviousPolicy?: boolean;


  config?: Record<string, any>;

  selectOptions?: any[] | null
  fieldType?:string
}
