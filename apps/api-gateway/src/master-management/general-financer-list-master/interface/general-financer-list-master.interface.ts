export interface GeneralFinancerList {
  id: string;
  iplFinancerId: string;
  name: string;
  sortOrder: number;
  active: boolean;
  deleted: boolean;
  createdBy?: string | null;
  updatedBy?: string | null;
  createdAt: Date;
  updatedAt: Date;
}
