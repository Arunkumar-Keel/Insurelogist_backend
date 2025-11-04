export class CreateMakeDto {  
  name: string;
  logo?: string;  
  isActive?: boolean;
}

export class UpdateMakeDto {
  id?:string;
  name?: string;
  logo?: string;  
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
}
