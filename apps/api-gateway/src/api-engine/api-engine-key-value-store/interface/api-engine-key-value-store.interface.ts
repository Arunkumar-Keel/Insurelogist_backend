
export interface ApiEngineKeyValueStore {
  id: string;
  categoryId: string;
  keyName: string;
  parentKeyId?: string | null;
  metadata: Record<string, any>;
  isActive: boolean;
  parent: boolean;
}
