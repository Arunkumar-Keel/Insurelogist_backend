export interface KeyValueStore {
  id: string;
  categoryId: string;
  keyName: string;
  parentKeyId?: string | null;
  sortOrder: number;
  active: boolean;
 }


