export interface MotorKeyValueStore {
  id: string;
  categoryId: string;
  keyName: string;
  parentKeyId?: string | null;
  sortOrder: number;
  isActive: boolean;
  isDeleted?: boolean;
  createdAt?: Date;
  updatedAt?: Date;
  createdBy:string;
  updatedBy:string;
  deletedBy:string;
  deletedAt?:Date;
  category?: { id: string; categoryName: string };
  parent?: { id: string; keyName: string };
  isTW?:boolean;
}


export interface KeyValue {
  id: string;
  keyName: string;
  sortOrder: number;
}

export interface ParentCategory {
  id: string;
  categoryName: string;
  description?: string | null;
  active: boolean;
  createdBy?: string | null;
  updatedBy?: string | null;
  createdAt: Date;
  updatedAt: Date;
  keyValues?: KeyValue[];
}

export interface MotorCategoryRelationWithParent {
  parentCategory: ParentCategory;
}
