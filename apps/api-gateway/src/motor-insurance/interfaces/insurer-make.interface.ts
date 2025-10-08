export interface InsurerMakeInterface {
  id: string;
  iplInsurerId: string;
  iplMakeId: string;
  insurerMakeId: string;
  name: string;
  active: boolean;
  deleted: boolean;
  createdBy?: string | null;
  updatedBy?: string | null;
  createdAt: Date;
  updatedAt: Date;
}
