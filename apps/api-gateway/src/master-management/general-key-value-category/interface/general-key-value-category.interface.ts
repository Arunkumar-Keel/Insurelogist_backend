export interface GeneralkeyValueCategory {
  id: string;  
  categoryName: string;
  code:string;
  description: string;
  parentId: string;
  active: boolean;
}



export interface GeneralCategoryRelation {
  parentCategoryId: string;
  childCategoryId: string;
  isActive: boolean;
   isDeleted?: boolean;
  createdAt?: Date;
  updatedAt?: Date;
  createdBy:string;
  updatedBy:string;
  deletedAt?:Date;
}
