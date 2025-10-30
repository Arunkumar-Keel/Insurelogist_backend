export interface InsurerKeyValueStore {
  id: string;                     
  categoryId: string;             
  keyName: string;                
  parentKeyId?: string | null;    
  sortOrder: number;              
  isActive: boolean;              
  isDeleted: boolean;             
  createdAt: Date;                
  updatedAt: Date;               
}
