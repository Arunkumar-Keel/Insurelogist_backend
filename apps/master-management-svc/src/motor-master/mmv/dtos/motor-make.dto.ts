export class CreateMakeDto {  
  name: string;
  logo?: string;  
  motorCategoryId?: string;
  isActive?: boolean;
}

export class UpdateMakeDto {
  id?:string;
  name?: string;
  logo?: string;  
  motorCategoryId?: string;
  isActive?: boolean;
  updatedAt : Date;
}

export class ListMakesDto {
  page?: number;
  limit?: number;
  isActive?: boolean;
  isDeleted?: boolean;
  createdBy?: string;
  updatedBy?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  searchTerm?: string;
  dropdown?: boolean;
  motorCategoryId?: string;
}
