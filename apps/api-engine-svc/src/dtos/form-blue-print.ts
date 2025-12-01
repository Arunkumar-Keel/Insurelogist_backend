export class CreateFormBlueprintDto {
  gProductId: string;
  apiCategoryId: string;
  version: string;
  jsonSchema: any;
  effectiveFrom: string;
  effectiveTo?: string;
  isActive?: boolean;
  createdBy? : string;
}

export class UpdateFormBlueprintDto {
  gProductId?: string;
  apiCategoryId?: string;
  version?: string;
  jsonSchema?: any;
  effectiveFrom?: string;
  effectiveTo?: string;
  isActive?: boolean;
  updatedAt?: string
  updatedBy?: string
}

export class DeleteFormBlueprintDto {
  ids: string[];
  deletedBy?: string;
}

export class FormBlueprintListDto {
  page?: number;
  limit?: number;
  searchTerm?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  isActive?: boolean;
  gProductId?: string;
  apiCategoryId?: string;
  dropdown?: boolean;
}