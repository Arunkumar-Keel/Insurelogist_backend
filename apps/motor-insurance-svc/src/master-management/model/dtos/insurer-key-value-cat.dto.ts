export class CreateInsurerKeyValueCategoryDto {
  iplInsurerId?: string;      
  categoryName: string;
  iplIdFormat?: string;
  description?: string;
  active?: boolean;
  deleted?: boolean;
  createdBy?: string;
  updatedBy?: string;
}

export class UpdateInsurerKeyValueCategoryDto {
  categoryName?: string;
  iplIdFormat?: string;
  description?: string;
  active?: boolean;
  deleted?: boolean;
  updatedBy?: string;
}
