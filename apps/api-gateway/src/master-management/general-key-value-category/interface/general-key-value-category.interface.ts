export interface GeneralkeyValueCategory {
  id: string;  
  categoryName: string;
  code:string;
  description: string;
  parentId: string;
  active: boolean;
}

export interface KeyValueNode {
  id: string;
  keyName: string;
  parentKeyId: string | null;
  sortOrder: number;
}

export interface GeneralKeyValueCategoryProduct {
  category: GeneralkeyValueCategory;
  parentChains: KeyValueNode[][];
}