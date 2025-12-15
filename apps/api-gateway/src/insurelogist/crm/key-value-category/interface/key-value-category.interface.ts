export interface keyValueCategory {
  id: string;  
  categoryName: string;
  code:string;
  description: string;
  parentId: string;
  isActive: boolean;
}


export interface ListKeyvalue {
  page: number;
  limit: number;
  filters?: Record<string, any>;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  searchTerm?: string;
  dropdown?: boolean;
   parentId?: string;
}