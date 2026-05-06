export interface CoverageValue {
  iplCoverageId: string;
  name: string;
  coverageType: string;
  description: string;
  autoApply: boolean;
  mandatory: boolean;
  isActive: boolean;
  isDeleted: boolean;
  isPreviousPolicy?: boolean;
  config?: Record<string, any>;

  isSelect?: boolean;
  selectOptions?: any[] | null
  fieldType?:string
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
