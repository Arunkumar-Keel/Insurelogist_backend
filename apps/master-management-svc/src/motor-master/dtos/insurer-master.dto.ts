export class CreateInsurerDto {
  iplInsurerId: string;
  companyName: string;
  companyCode?: string;
  companyType: string;
  iplIntegrated?: boolean;
  websiteUrl?: string;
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
  iplIntegrated?: boolean;
  websiteUrl?: string;
  sortOrder?: number;
  isActive?: boolean;
  deleted?: boolean;
  updatedBy?: string;
}
