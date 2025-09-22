// interfaces/motor-body-style.interface.ts
export interface VehicleBodyType {
  iplBodyTypeId: string;
  name: string;
  active?: boolean;
  deleted?: boolean;
  createdBy: string;
  updatedBy?: string;
}
