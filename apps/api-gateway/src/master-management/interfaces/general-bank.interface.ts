export interface GeneralBankInterface {
  iplBankId: string;
  name: string;
  active?: boolean;
  deleted?: boolean;
  createdBy: string;
  updatedBy?: string;
}
