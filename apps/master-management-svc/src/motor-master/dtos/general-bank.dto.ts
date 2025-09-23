export class CreateGeneralBankDto {
  iplBankId: string;
  name: string;
  active?: boolean;
  deleted?: boolean;
  createdBy?: string;
  updatedBy?: string;
}

export class UpdateGeneralBankDto {
  name: string;
  active?: boolean;
  deleted?: boolean;
  updatedBy?: string;
}
