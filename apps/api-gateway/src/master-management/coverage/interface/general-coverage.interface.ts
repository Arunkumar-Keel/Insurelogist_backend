export interface CoverageValue {
  iplCoverageId: string;
  name: string;
  coverageType: string;
  description: string;
  autoApply: boolean;
  mandatory: boolean;
  isActive: boolean;
  isDeleted: boolean;
}

export interface ListGeneralCoverageParams {
  page: number;
  limit: number;
  filters?: Record<string, any>;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
  searchTerm?: string;
  dropdown?: boolean;
  parentId?: string;
}
