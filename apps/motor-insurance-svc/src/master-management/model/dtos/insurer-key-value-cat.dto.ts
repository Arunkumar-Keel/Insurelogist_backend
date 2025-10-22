export class CreateInsurerKeyValueCategoryDto {
  iplInsurerId?: string;      
  categoryName: string;
  iplIdFormat?: string;
  description?: string;
  active?: boolean;
  deleted?: boolean;
  createdBy?: string;
  updatedBy?: string;
  parentCategoryId?:string;
}

  export class UpdateInsurerKeyValueCategoryDto {
    id: string;
    parentCategoryId?:string;
    categoryName?: string;
    iplIdFormat?: string;
    description?: string;
    active?: boolean;
    deleted?: boolean;
    updatedBy?: string;
  }
