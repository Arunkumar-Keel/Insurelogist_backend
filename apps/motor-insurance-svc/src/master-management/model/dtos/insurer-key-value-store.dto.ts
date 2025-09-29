export class CreateInsurerKeyValueStoreDto {
  iplInsurerId: string;
  categoryId: string;
  iplId: string;
  keyName: string;
  insurerValueId: string;
  parentKeyId?: string;
  sortOrder?: number;
  active?: boolean;
  deleted?: boolean;
  createdBy?: string;
  updatedBy?: string;
}

export class UpdateInsurerKeyValueStoreDto {
  categoryId?: string;
  iplId?: string;
  keyName?: string;
  insurerValueId?: string;
  parentKeyId?: string;
  sortOrder?: number;
  active?: boolean;
  deleted?: boolean;
  updatedBy?: string;
}
