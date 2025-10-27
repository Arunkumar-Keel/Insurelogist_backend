export class CreateInsurerBankBranchDto {
  gInsurerId: string;
  gBankBranchId: string;
  code: string;
  name: string;
  branchCode?: string;
  iBankId: string;
  isActive?: boolean;
  createdBy?: string;
}

export class UpdateInsurerBankBranchDto {
  gInsurerId?: string;
  gBankBranchId?: string;
  code?: string;
  name?: string;
  branchCode?: string;
  iBankId?: string;
  isActive?: boolean;
  updatedBy?: string;
}