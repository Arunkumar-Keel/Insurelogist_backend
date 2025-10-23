export interface InsurerKeyValueStoreInterface {
  id: string;
  gInsurerId: string;
  categoryId: string;
  baseKvsId: string;
  code: string;
  keyName: string;
  parentKeyId?: string;
  isActive: boolean;
  isDeleted: boolean;
  createdBy?: string;
  updatedBy?: string;
  deletedBy?: string;
}