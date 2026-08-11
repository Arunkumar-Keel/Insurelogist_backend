export interface GeneralInsurer {
  id: string;
  companyName: string;
  companyCode?: string;
  companyType?: string;
  logo? : string;
  websiteUrl?: string;
  isHealth?: boolean;
  isMotor?: boolean;
  sortOrder?: number;
  isActive: boolean;
  isDeleted: boolean;
  createdBy: string;
  updatedBy?: string;
  createdAt?: Date;
  updatedAt?: Date;
  deletedAt?:Date;
  deletedBy:string
}
