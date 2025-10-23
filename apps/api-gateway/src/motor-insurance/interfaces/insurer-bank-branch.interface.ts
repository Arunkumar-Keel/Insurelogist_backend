export interface InsBankBranchInterface {
  id: string;
  gInsurerId: string;
  gBankBranchId: string;
  code: string;
  name: string;
  branchCode?: string;
  iBankId: string;
  isActive: boolean;
  isDeleted: boolean;
  createdBy?: string;
  updatedBy?: string;
  deletedBy?: string;
}