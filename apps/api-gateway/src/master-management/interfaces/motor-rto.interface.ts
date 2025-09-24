export interface RTOValue {
  id: string;
  iplRtoId: string;
  displayName: string;
  name:string;
  rtoCode:string
  cityId: string;
  districtId: string;
  stateId: string;
  rtoRegionId: string;
  rtoZoneId: string;
  iplCityId: string;
  iplDistrictId: string;
  iplStateId: string;
  iplRtoRegionId: string;
  iplRtoZoneId: string;
  active: boolean;
  deleted: boolean;
  createdBy: string;
  updatedBy?: string;
  createdAt?: Date;
  updatedAt?: Date;
}
