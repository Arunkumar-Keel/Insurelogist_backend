export class CreateInsurerDto {
  id: string;
  companyName: string;
  companyCode?: string;
  companyType: string;
  logo?: string;
  websiteUrl?: string;
  isHealth?: boolean;
  isMotor?: boolean;
  sortOrder?: number;
  isActive?: boolean;
  deleted?: boolean;
  createdBy?: string;
  updatedBy?: string;
}

export class UpdateInsurerDto {
  companyName?: string;
  companyCode?: string;
  companyType?: string;
  logo?: string;
  websiteUrl?: string;
  isHealth?: boolean;
  isMotor?: boolean;
  sortOrder?: number;
  isActive?: boolean;
  deleted?: boolean;
  updatedBy?: string;
}
