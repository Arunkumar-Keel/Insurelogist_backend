export class CreateInsurerKeyValueCategoryDto {
  gInsurerId?: string;
  categoryName: string;
  code : string;
  description?: string;
  parentCategoryId?: string;
  isActive?: boolean;
  createdBy?: string;
}

export class UpdateInsurerKeyValueCategoryDto {
  id?: string;
  gInsurerId?: string;
  categoryName?: string;
  code? : string;
  description?: string;
  parentCategoryId?: string;
  isActive?: boolean;
  updatedBy?: string;
}