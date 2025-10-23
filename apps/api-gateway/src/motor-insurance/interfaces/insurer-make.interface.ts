export interface InsurerMakeInterface {
  id: string;
  gInsurerId: string;
  mMakeId: string;
  code: string;
  name: string;
  isActive: boolean;
  isDeleted: boolean;
  createdBy?: string;
  updatedBy?: string;
  deletedBy?: string;
}
