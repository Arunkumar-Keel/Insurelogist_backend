export interface InsurerCountryValue {
  id: string;
  iplInsurerId: string;
  iplCountryId: string;
  insurerCountryId: string;
  name: string;
  code: string;
  active: boolean;
  deleted: boolean;
  createdBy?: string;
  updatedBy?: string;
  createdAt: Date;
  updatedAt: Date;
}
