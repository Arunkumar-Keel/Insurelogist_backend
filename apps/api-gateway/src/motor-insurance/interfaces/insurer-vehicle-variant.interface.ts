export interface IInsurerVariantInterface {
  id: string;
  gInsurerId: string;
  mVariantId: string;
  code: string;
  name: string;
  iModelId: string;
  iFuelTypeId: string;
  iBodyTypeId?: string;
  iBodyStyleId?: string;
  engineCapacity?: number;
  seatCapacity?: number;
  carryingCapacity?: number;
  wheels?: number;
  launchYear?: number;
  isActive: boolean;
  isDeleted: boolean;
  createdBy?: string;
  updatedBy?: string;
  deletedBy?: string;
  createdAt: Date;
  updatedAt: Date;
  deletedAt?: Date;
}