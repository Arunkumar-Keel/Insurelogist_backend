export class CreateBranchDto {
  iplBankBranchId: string;
  iplBankId: string;
  bankId: string;
  name: string;
  code?: string;
  active?: boolean;
  deleted?: boolean;
  createdBy?: string;
  updatedBy?: string;
}

export class UpdateBranchDto {
  name?: string;
  code?: string;
  active?: boolean;
  deleted?: boolean;
  updatedBy?: string;
}

export class CreateAddressDto {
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
  createdBy?: string;
  updatedBy?: string;
}

export class UpdateAddressDto {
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

export class CreateBranchWithAddressDto {
  branch: CreateBranchDto;
  address: CreateAddressDto;
}

export class UpdateBranchWithAddressDto {
  branch: UpdateBranchDto;
  address: UpdateAddressDto;
}
