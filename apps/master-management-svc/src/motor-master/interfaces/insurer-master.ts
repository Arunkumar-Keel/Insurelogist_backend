export interface insurerMaster {
  iplInsurerId: string;
  companyName: string;
  companyCode?: string;
  companyType: string;
  iplIntegrated?: boolean;
  websiteUrl: string;
  sortOrder?: number;
  active?: boolean;
}