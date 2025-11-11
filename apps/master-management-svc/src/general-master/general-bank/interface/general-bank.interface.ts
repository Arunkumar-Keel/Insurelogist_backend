export interface GeneralBank {
  id: string;               
  name: string;     
    logo: string;        
  isActive: boolean;        
  isDeleted: boolean;       
  createdBy?: string | null; 
  updatedBy?: string | null; 
  deletedBy?: string | null; 
  createdAt: Date;          
  updatedAt?: Date | null;  
  deletedAt?: Date | null; 
}
