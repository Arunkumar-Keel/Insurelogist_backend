export interface Branch {
  iplBankBranchId: string;
  iplBankId: string;
  bankId: string;
  name: string;
  code?: string;
  active?: boolean;
  deleted?: boolean;
  createdBy: string;
}

export interface Address {
  addressLine1: string;
  addressLine2?: string;
  landmark?: string;
  pinCodeId: string;
  cityId: string;
  districtId: string;
  stateId: string;
  countryId: string;
  latitude?: number;
  longitude?: number;
  createdBy: string;
}

export interface BranchWithAddress {
  branch: Branch;
  address: Address;
}

export interface UpdateBranch {
  name?: string;
  code?: string;
  active?: boolean;
  deleted?: boolean;
  updatedBy?: string;
}

export interface UpdateAddress {
  addressLine1?: string;
  addressLine2?: string;
  landmark?: string;
  pinCodeId: string;
  cityId: string;
  districtId: string;
  stateId: string;
  countryId: string;
  latitude?: number;
  longitude?: number;
  updatedBy?: string;
}

export interface UpdateBranchWithAddress {
  branch: UpdateBranch;
  address: UpdateAddress;
}
