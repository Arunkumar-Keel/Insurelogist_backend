export interface GeneralKeyValueCategory {
  id: string;
  categoryName: string;
  code:string;
  description?: string;
  isActive: boolean;
  isDeleted?: boolean;
  createdAt?: Date;
  updatedAt?: Date;
  deletedAt?:Date;
  createdBy:string;
  updateBy:string;
  deletedBy:string;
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
export interface KeyValueNode {
  id: string;
  keyName: string;
  parentKeyId: string | null;
  code?: string;        // optional, if you want to include it
  categoryId?: string;  // optional, if you want to include it
  sortOrder?: number;   // optional
  children?: KeyValueNode[]; 
}

export interface GeneralKeyValueCategoryProduct {
  category: GeneralKeyValueCategory;
  parentChains: ParentChain[]; 
}

export interface ParentChain {
  children: KeyValueNode[]; // matches proto repeated KeyValueNode
}