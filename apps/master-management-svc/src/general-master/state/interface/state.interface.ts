export interface GeneralState {
  id: string;
  countryId: string;      
  name: string;           
  code?: string;          
  displayName: string;    
  isActive: boolean;      
  isDeleted: boolean;     
  createdAt: Date;
  updatedAt: Date;
  deletedAt:Date;
  deletedBy:string;
  createdBy:string;
  updatedBy:string;
}
