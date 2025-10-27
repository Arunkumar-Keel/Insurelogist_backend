export interface VehicleBodyTypeInterface {
  id: string;
  gInsurerId: string;
  mBodyTypeId: string;
  code: string;
  name: string;
  isActive: boolean;
  isDeleted: boolean;
  createdBy?: string;
  updatedBy?: string;
  deletedBy?: string;
}