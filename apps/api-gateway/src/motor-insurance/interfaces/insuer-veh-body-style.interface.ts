export interface VehicleBodyStyleInterface {
  id: string;
  gInsurerId: string;
  mBodyStyleId: string;
  code: string;
  name: string;
  iBodyTypeId: string;
  isActive: boolean;
  isDeleted: boolean;
  createdBy?: string;
  updatedBy?: string;
  deletedBy?: string;
  createdAt: Date;
  updatedAt: Date;
  deletedAt?: Date;
}
