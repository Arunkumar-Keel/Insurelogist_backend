export interface Branch {
  iplBankId: string;
  bankId: string;
  name: string;
  code?: string;
  active?: boolean;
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
}

export interface BranchWithAddress {
  branch: Branch;
  address: Address;
}

export interface UpdateBranch {
  id : string;
  name?: string;
  code?: string;
  active?: boolean;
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
}

export interface UpdateBranchWithAddress {
  branch: UpdateBranch;
  address: UpdateAddress;
}
