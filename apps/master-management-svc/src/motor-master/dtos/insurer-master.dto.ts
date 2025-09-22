export class CreateInsurerDto {
  iplInsurerId: string;
  companyName: string;
  companyCode?: string;
  companyType: string;
  iplIntegrated?: boolean;
  websiteUrl: string;
  sortOrder?: number;
  active?: boolean;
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
  active?: boolean;
  deleted?: boolean;
  updatedBy?: string;
}
