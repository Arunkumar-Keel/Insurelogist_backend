export interface InsurerDistrictValue {
  id: string;
  iplInsurerId: string;
  iplDistrictId: string;
  insurerStateId: string;
  stateId: string;
  insurerDistrictId: string;
  name: string;
  active: boolean;
  deleted: boolean;
  createdBy?: string;
  updatedBy?: string;
  createdAt: Date;
  updatedAt: Date;
}