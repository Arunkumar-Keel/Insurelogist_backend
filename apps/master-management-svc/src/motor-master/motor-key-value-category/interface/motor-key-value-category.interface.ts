export interface MotorKeyValueCategory {
  id: string;
  categoryName: string;
  description?: string;
  isActive: boolean;
  isDeleted?: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface MotorCategoryRelation {
  parentCategoryId: string;
  childCategoryId: string;
  isActive: boolean;
   isDeleted?: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}
