export interface VehicleMake {
  id: string;
  name: string;
  logo?: string;
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface Listmakes {
  page: number;
  limit: number;
  filters?: Record<string, any>;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  searchTerm?: string;
  dropdown?: boolean;
}

