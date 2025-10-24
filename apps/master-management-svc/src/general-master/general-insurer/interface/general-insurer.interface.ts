export interface GeneralInsurer {
  id: string;
  companyName: string;
  companyCode?: string;
  companyType?: string;
  websiteUrl?: string;
  sortOrder?: number;
  isActive: boolean;
  isDeleted: boolean;
  createdBy: string;
  updatedBy?: string;
  createdAt?: Date;
  updatedAt?: Date;
}
