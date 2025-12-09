
export interface OrchestrationKeyValueStore {
  id: string;
  categoryId: string;
  keyName: string;
  parentKeyId?: string | null;
  metadata: Record<string, any>;
  isActive: boolean;
  parent: boolean;
}
