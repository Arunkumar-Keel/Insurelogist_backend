export interface GeneralKeyValueCategory {
  id: string;
  categoryName: string;
  code:string;
  description?: string;
  isActive: boolean;
  isDeleted?: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface GeneralCategoryRelation {
  parentCategoryId: string;
  childCategoryId: string;
  isActive: boolean;
   isDeleted?: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}
