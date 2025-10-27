export class CreateInsurerBankDto {
  gInsurerId: string;
  gBankId: string;
  code: string;
  name: string;
  isActive?: boolean;
  createdBy?: string;
}

export class UpdateInsurerBankDto {
  gInsurerId?: string;
  gBankId?: string;
  code?: string;
  name?: string;
  isActive?: boolean;
  updatedBy?: string;
}