export interface InsurerKeyValueStore {
  id: string;
  gInsurerId: string;
  categoryId: string;
  baseKvsId: string;
  code: string;
  keyName: string;
  parentKeyId?: string | null;
  isActive: boolean;
  isDeleted: boolean;
  createdBy?: string | null;
  updatedBy?: string | null;
  deletedBy?: string | null;
  createdAt: Date;
  updatedAt: Date;
  deletedAt?: Date | null;
}