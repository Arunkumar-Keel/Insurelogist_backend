
export class CreateFormTemplateDto {
  blueprintId: string;
  uiSchemaId: string;
  sectionIds: string[];
  name: string;
  displayLabel: string;
  validationRules?: any;
  conditionalLogic?: any;
  version: string;
  isActive?: boolean;
  createdBy?: string;
}

export class UpdateFormTemplateDto {
  blueprintId?: string;
  uiSchemaId?: string;
  sectionIds?: string[];
  name?: string;
  displayLabel?: string;
  validationRules?: any;
  conditionalLogic?: any;
  version?: string;
  isActive?: boolean;
  updatedBy?: string;
}

export class ListFormTemplateDto {
  page?: number;
  limit?: number;
  isActive?: boolean;
  isDeleted?: boolean;
  blueprintId?: string;
  uiSchemaId?: string;
  name?: string;
  createdBy?: string;
  updatedBy?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  searchTerm?: string;
  dropdown?: boolean;
}

export class DeleteFormTemplateDto {
  ids: string[];
}