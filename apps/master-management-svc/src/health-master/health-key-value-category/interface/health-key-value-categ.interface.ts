export interface HealthKeyValueCategory {
  id: string;
  categoryName: string;
  code:string;
  description?: string;
  isActive: boolean;
  isDeleted?: boolean;
  createdAt?: Date;
  updatedAt?: Date;
  deletedAt?:Date;
  updatedBy:string;
  deletedBy:string;
  createdBy:string;
}

export interface HealthCategoryRelation {
  parentCategoryId: string;
  childCategoryId: string;
  isActive: boolean;
   isDeleted?: boolean;
  createdAt?: Date;
  updatedAt?: Date;
  deletedAt?:Date;
  updatedBy:string;
  deletedBy:string;
  createdBy:string;
}
