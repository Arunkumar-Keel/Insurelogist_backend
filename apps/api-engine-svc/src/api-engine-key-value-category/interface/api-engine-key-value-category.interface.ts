export interface ApiEngineKeyValueCategory {
  id: string;
  categoryName: string;
  description?: string;
  isActive: boolean;
  isDeleted?: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface ApiEngineCategoryRelation {
  parentCategoryId: string;
  childCategoryId: string;
  isActive: boolean;
   isDeleted?: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}
