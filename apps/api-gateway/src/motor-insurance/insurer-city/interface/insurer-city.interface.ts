export interface CityValue {
  id: string;
  iplInsurerId: string;
  iplCityId: string;
  insurerDistrictId: string;
  districtId: string;
  insurerCityId?: string;
  name: string;
  active: boolean;
  deleted: boolean;
  createdBy?: string;
  updatedBy?: string;
  createdAt: Date;
  updatedAt: Date;
}
