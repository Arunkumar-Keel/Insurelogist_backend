export interface InsurerStateValue{
    id: string;
  iplInsurerId: string;
  iplStateId: string;
  insurerCountryId: string;
  countryId: string;
  insurerStateId: string;
  name: string;
  code: string;
  active: boolean;
  deleted: boolean;
  createdBy?: string;
  updatedBy?: string;
  createdAt: Date;
  updatedAt: Date;
}