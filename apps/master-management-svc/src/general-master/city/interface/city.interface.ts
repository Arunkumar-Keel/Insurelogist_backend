export interface GeneralCity {
  id: string;
  districtId: string;       
  name: string;             
  displayName: string;      
  isActive: boolean;          
  isDeleted?: boolean;     
  createdBy?: string;
  updatedBy?: string;
  createdAt?: Date;
  updatedAt?: Date;
  deletedAt?:Date;
  deletedBy?:string;
}