export interface KeyValueStore {
  id: string;
  categoryId: string;
  keyName: string;
  parentKeyId?: string | null;
  sortOrder: number;
  active: boolean;
 }

export interface ListKeyValueStoreParams {
  page: number;
  limit: number;
  filters?: Record<string, any>;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  searchTerm?: string;
  dropdown?: boolean;
}
