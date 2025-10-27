export interface RTOValue {
  id: string;
  displayName: string;
  name:string;
  rtoCode:string
  cityId: string;
  rtoRegionId: string;
  rtoZoneId: string;
  isActive: boolean;
  deleted: boolean;
  createdBy: string;
  updatedBy?: string;
  createdAt?: Date;
  updatedAt?: Date;
}
