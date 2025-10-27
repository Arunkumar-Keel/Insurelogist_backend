export interface InsurerDistrictValue {
  id: string;
  gInsurerId: string;
  gDistrictId: string;
  code: string;
  name: string;
  iStateId: string;
  isActive?: boolean;
  isDeleted?: boolean;
  createdBy?: string;
  updatedBy?: string;
  deletedBy?: string;
  createdAt: Date;
  updatedAt: Date;
  deletedAt?: Date;
}
