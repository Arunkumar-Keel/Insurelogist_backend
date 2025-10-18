export class CreateBodyTypeDto {
  name: string;
  isActive?: boolean;
}

export class UpdateBodyTypeDto {
  name: string;
  isActive?: boolean;
  deleted?: boolean;
  updatedBy?: string;
}

export class ListBodyTypeDto {
  page?: number;
  limit?: number;
  isActive?: boolean;
  isDeleted?: boolean;
  createdBy?: string;
  updatedBy?: string;
  sortBy?: string;
  sortOrder?: "asc" | "desc" = "desc";
  searchTerm?: string;
  dropdown?: boolean;
}
