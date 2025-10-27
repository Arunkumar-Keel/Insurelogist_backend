export class CreateInsurerKeyValueStoreDto {
  gInsurerId: string;
  categoryId: string;
  baseKvsId: string;
  code: string;
  keyName: string;
  parentKeyId?: string;
  isActive?: boolean;
  isDeleted?: boolean;
  createdBy?: string;
}

export class UpdateInsurerKeyValueStoreDto {
  categoryId?: string;
  baseKvsId?: string;
  code?: string;
  keyName?: string;
  parentKeyId?: string;
  isActive?: boolean;
  isDeleted?: boolean;
  updatedBy?: string;
}
