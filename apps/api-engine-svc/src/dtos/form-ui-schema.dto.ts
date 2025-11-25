export class CreateFormUiSchemaDto {
  blueprintId: string;
  version: string;
  uiSchema: any;
  isActive?: boolean;
  createdBy?: string;
}

export class UpdateFormUiSchemaDto {
  blueprintId?: string;
  version?: string;
  uiSchema?: any;
  isActive?: boolean;
  updatedBy?: string;
}

export class ListFormUiSchemaDto {
  page?: number;
  limit?: number;
  isActive?: boolean;
  isDeleted?: boolean;
  blueprintId?: string;
  version?: string;
  createdBy?: string;
  updatedBy?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  searchTerm?: string;
  dropdown?: boolean;
}

export class DeleteFormUiSchemaDto {
  ids: string[];
}