export interface VehicleVariant {
  id: string;
  name: string;
  motorCategoryId: string;
  motorModelId: string;
  normalizedMmv?: string;
  fuelTypeId: string;
  bodyTypeId: string;
  bodyStyleId?:string;
  engineCapacity: number;
  seatCapacity: number;
  carryingCapacity: number;
  iibCode: number;
  wheels: number;
  launchYear?: number;
  active: boolean;
  createdBy?: string;
  updatedBy?: string;
  createdAt: Date;
  updatedAt: Date;
  deletedAt?: Date;
  deletedBy?: string;
  
}
