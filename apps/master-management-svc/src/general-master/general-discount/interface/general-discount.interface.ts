export interface GeneralDiscount {
  id: string;
  name: string;
  description?: string | null;
  maxLimit?: number | null;
  autoApply: boolean;
  mandatory: boolean;
  isActive: boolean;
  isDeleted?: boolean;
  createdBy?: string | null;
  updatedBy?: string | null;
  deletedBy?: string | null;
  createdAt?: Date;
  updatedAt?: Date;
  deletedAt?: Date | null;
  isPreviousPolicy?: boolean;

  config?:any;
}

export interface GeneralProductDiscountMap {
  id: string;
  discountId: string;
  productId: string;
  policyTypeId: string;
  isActive?: boolean;
  isDeleted?: boolean;
  createdBy?: string | null;
  updatedBy?: string | null;
  deletedBy?: string | null;
  createdAt?: Date;
  updatedAt?: Date;
  deletedAt?: Date | null;
}
