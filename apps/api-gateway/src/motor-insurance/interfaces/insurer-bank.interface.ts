export interface InsurerBankInterface {
  id: string;
  gInsurerId: string;
  gBankId: string;
  code: string;
  name: string;
  isActive: boolean;
  isDeleted: boolean;
  createdBy?: string;
  updatedBy?: string;
  deletedBy?: string;
}