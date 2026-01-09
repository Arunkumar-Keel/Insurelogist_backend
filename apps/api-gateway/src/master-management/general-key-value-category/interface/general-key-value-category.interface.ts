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
  code?: string;        // optional, if you want to include it
  categoryId?: string;  // optional, if you want to include it
  sortOrder?: number;   // optional
  children?: KeyValueNode[]; 
}

export interface GeneralKeyValueCategoryProduct {
  category: GeneralkeyValueCategory;
  parentChains: ParentChain[]; 
}

export interface ParentChain {
  children: KeyValueNode[]; // matches proto repeated KeyValueNode
}