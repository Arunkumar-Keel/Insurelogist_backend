export interface GeneralKeyValueStore {
  id: string;  
  categoryId: string;
  keyName: string;
  parentKeyId?: string | null;
  sortOrder: number;
  active: boolean;
  parent:boolean;
}
