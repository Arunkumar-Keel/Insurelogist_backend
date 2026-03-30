export interface Page {
    id: string;
    pageName: string;
    pageCode: string;
    description?: string;
    isActive?: boolean;
    isDeleted: boolean;
    createdBy?: string;
    updatedBy?: string;
    deletedBy?: string;

}


export interface ListPage {
  page: number;
  limit: number;
  filters?: Record<string, any>;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  searchTerm?: string;
  dropdown?: boolean;
}