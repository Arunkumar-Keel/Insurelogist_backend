export interface KeyValueStore {
  id: string;                     
  categoryId: string;             
  keyName: string;    
  code?:string;            
  parentKeyId?: string | null;    
  sortOrder: number;              
  isActive: boolean;              
  isDeleted: boolean;             
  createdAt: Date;                
  updatedAt: Date;  
  deletedAt:Date;
  updatedBy:string;
  createdBy:string;
  deletedBy:string;             
}
