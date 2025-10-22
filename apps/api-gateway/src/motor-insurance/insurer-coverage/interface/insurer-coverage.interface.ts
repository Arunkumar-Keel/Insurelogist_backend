export interface InsurerCoverageValue {
  id: string; 
  name: string; 
  insCoverageId: string; 

  iplInsurerId: string; 
  iplCoverageId: string; 
  internalCoverageTypeId: string; 
  iplCoverageTypeId: string; 
  iplProductId: string; 
  internalProductId: string; 
  insurerAddonId: string; 
  internalPolicyTypeId: string; 
  active: boolean; 
  deleted: boolean; 
  createdBy?: string;
  updatedBy?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface ListInsurerCoverageParams {
  page: number;
  limit: number;
  filters?: Record<string, any>;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  searchTerm?: string;
  dropdown?: boolean;
   parentId?: string;
}
