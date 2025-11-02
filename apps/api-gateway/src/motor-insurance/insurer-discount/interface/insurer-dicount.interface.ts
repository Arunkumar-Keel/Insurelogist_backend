export interface InsurerDiscountValue {
  id: string;
  gInsurerId: string;
  gDiscountId: string;
  name: string;
  code: string;
  gProductId : string;
  gPolicyTypeId: string;
  isActive: boolean;
  isDeleted: boolean;
  createdBy?: string;
  updatedBy?: string;
  deletedBy?: string;
  createdAt: Date;
  updatedAt: Date;
  deletedAt?: Date | null;
}
