export interface GeneralPincode {
  id: string;             
  cityId: string;          
  pincode: string;         
  isActive: boolean;      
  isDeleted?: boolean;    
  createdAt?: Date;        
  updatedAt?: Date;   
  deletedAt?:Date;
  deletedBy:string;
  updatedBy:string;
  createdBy:string;     
}
