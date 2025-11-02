export interface InsurerCoverageValue {
  id: string;
  gInsurerId: string;
  gCoverageId: string;
  gCoverageTypeId: string;
  name: string;
  code: string;
  gProductId : string;
  gPolicyTypeId : string;
  isActive: boolean;
  isDeleted: boolean;
  createdBy?: string;
  updatedBy?: string;
  deletedBy?: string;
  createdAt: Date;
  updatedAt: Date
  deletedAt?: Date;
}

export interface ListInsurerCoverageParams {
  page?: number;
  limit?: number;
  filters?: Record<string, any>;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  searchTerm?: string;
  dropdown?: boolean;
  gInsurerId?: string;
  gCoverageTypeId?: string;
  gCoverageId?: string; 
  gProductId? : string;
  gPolicyTypeId? : string;
  iCoverageId? : string;
  isActive?: boolean;
  isDeleted?: boolean;
}
