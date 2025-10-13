export interface RtoMaster {
  id: string;
  iplInsurerId: string;
  iplRtoId?: string;
  insurerRtoId: string;
  rtoCode: string;
  rtoName: string;
  insurerRtoRegionId: string;
  rtoRegionId: string;
  insurerZoneId: string;
  rtoZoneId: string;
  insurerCityId: string;
  cityId: string;
  insurerDistrictId: string;
  districtId: string;
  insurerStateId: string;
  stateId: string;
  active: boolean;
  deleted: boolean;
  createdBy?: string;
  updatedBy?: string;
  createdAt: Date;
  updatedAt: Date;
}
