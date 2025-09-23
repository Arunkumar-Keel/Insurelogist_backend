export interface CityValue {
  id: string;           
  iplCityId: string;     
  districtId: string;     
  name: string;           
  displayName?: string;   
  active: boolean;        
  deleted: boolean;      
  createdBy?: string;     
  updatedBy?: string;     
  createdAt: Date;        
  updatedAt: Date;        
}
