export interface InsurerStateValue {
  id: string;
  gInsurerId: string;
  gStateId: string;
  code: string;
  name: string;
  stateCode: string;
  iCountryId: string;
  isActive: boolean;
  isDeleted: boolean;
  createdBy?: string;
  updatedBy?: string;
  deletedBy?: string;
  createdAt: Date;
  updatedAt: Date;
  deletedAt?: Date;
}
