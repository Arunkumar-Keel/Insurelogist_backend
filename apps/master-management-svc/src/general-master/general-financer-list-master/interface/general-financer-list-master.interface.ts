export interface GeneralFinancerList {
  id: string;
  name: string;
  logo ?: string;
  sortOrder: number;
  isActive: boolean;
  isDeleted: boolean;
  createdBy?: string | null;
  updatedBy?: string | null;
  deletedBy?: string | null;
  createdAt: Date;
  updatedAt: Date;
  deletedAt?: Date | null;
}
