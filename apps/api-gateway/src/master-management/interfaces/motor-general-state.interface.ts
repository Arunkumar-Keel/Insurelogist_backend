export interface StateValue {
  id: string;
  name: string;
  countryId: string;        
  iplStateId?: string;     
  iplCountryId: string;     
  code?: string;           
  displayName?: string;    
  active: boolean;
  deleted: boolean;
  createdBy?: string;      
  updatedBy?: string;       
  createdAt?: Date;        
  updatedAt?: Date;
}