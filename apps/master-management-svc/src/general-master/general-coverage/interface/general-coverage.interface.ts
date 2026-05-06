export interface GeneralProductCoverageMap {
  id: string;
  productId: string;
  coverageId: string;
  policyTypeId: string;
  isActive: boolean;
  isDeleted: boolean;
  createdBy?: string;
  updatedBy?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface GeneralCoverage {
  id: string;
  name: string;
  description?: string;
  autoApply: boolean;
  mandatory: boolean;
  coverageTypeId: string;
  isActive: boolean;
  isDeleted: boolean;
  createdBy?: string;
  updatedBy?: string;
  deletedBy?: string;
  createdAt: Date;
  updatedAt: Date;
  deletedAt?: Date | null;
  motorCategoryId: string;
  isPreviousPolicy?: boolean;
  config?: Record<string, any>;
  
  isSelect?: boolean;
  selectOptions?: any[] | null;
  fieldType?:string;
  
}
