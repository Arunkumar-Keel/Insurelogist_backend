export interface StateValue {
  id: string;
  name: string;
  countryId: string;        
  iplStateId?: string;     
  iplCountryId: string;     
  code?: string;           
  displayName?: string;    
  isActive: boolean;
  isDeleted: boolean;
  createdBy?: string;      
  updatedBy?: string;       
  createdAt?: Date;        
  updatedAt?: Date;
}