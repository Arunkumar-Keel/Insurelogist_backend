export interface InsurerKeyValueStore {
  id: string;
  iplInsurerId: string;
  categoryId: string;
  iplId: string;
  keyName: string;
  insurerValueId: string;
  parentKeyId?: string;
  sortOrder: number;
  active: boolean;
  deleted: boolean;
  createdBy?: string;
  updatedBy?: string;
}
