export interface KeyValueStore {
  id: string;  
  categoryId: string;
  keyName: string;
  code?:string;
  parentKeyId?: string | null;
  sortOrder: number;
  active: boolean;
  parent:boolean;
}
