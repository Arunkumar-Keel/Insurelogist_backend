export interface GeneralCountry {
  id: string;             
  name: string;           
  code: string;           
  displayName: string;    
  isActive: boolean;      
  isDeleted: boolean;     
  createdBy?: string;     
  updatedBy?: string;     
  deletedBy?: string;     
  createdAt?: Date;       
  updatedAt?: Date;      
  deletedAt?: Date;      
}
