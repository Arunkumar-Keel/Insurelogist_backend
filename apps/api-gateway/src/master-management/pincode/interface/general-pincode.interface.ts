export interface GeneralPincodeValue {
  id: string;
  iplCityId: string;
  cityId: string;
  iplDistrictId: string;
  districtId: string;
  iplStateId: string;
  stateId: string;
  iplCountryId: string;
  countryId: string;
  pincode: string;
  active: boolean;
  deleted: boolean;
  createdBy?: string;
  updatedBy?: string;
  createdAt?: Date;
  updatedAt?: Date;
}
