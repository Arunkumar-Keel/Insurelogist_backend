export interface InsurerFinancer  {
  id: string;
  iplInsurerId: string;
  iplFinancerId?: string;
  insurerFinancerId: string;
  name: string;
  active: boolean;
  deleted: boolean;
}
