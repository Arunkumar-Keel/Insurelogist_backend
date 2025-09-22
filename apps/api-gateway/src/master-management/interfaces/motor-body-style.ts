// interfaces/motor-body-style.interface.ts
export interface VehicleBodyStyle {
  iplBodyStyleId: string;
  name: string;
  iplBodyTypeId: string;
  active?: boolean;
  deleted?: boolean;
  createdBy: string;
  updatedBy?: string;
}
