export interface InsurerPincodeValue {
  id: string;
  gInsurerId: string;
  gPincodeId: string;
  code: string;
  pinCode: string;
  iCityId: string;
  isActive?: boolean;
  isDeleted?: boolean;
  createdBy?: string | null;
  updatedBy?: string | null;
  deletedBy?: string | null;
  createdAt: Date;
  updatedAt: Date;
  deletedAt?: Date | null;
}
