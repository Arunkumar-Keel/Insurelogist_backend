export interface GeneralFinancerList {
  id: string;
  name: string;
  logo ?: string,
  sortOrder: number;
  isActive: boolean;
  isDeleted?: boolean;
  createdBy?: string | null;
  updatedBy?: string | null;
  createdAt: Date;
  updatedAt: Date;
}
