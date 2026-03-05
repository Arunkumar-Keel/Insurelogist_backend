export interface VehicleMake {
  id: string;
  name: string;
  logo?: string;
  motorCategoryId?: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  motorCategory?: any;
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

export interface MakeResponse {
  id: string;
  name: string;
  logo: string;
  motorCategoryId?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  motorCategory?: any;
}
