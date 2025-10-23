export interface InsurerVehModelInterface {
  id: string;
  gInsurerId: string;
  mModelId: string;
  code: string;
  name: string;
  iMakeId: string;
  isActive: boolean;
  isDeleted: boolean;
  createdBy?: string;
  updatedBy?: string;
  deletedBy?: string;
}
