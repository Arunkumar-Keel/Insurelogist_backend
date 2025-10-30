export interface CityValue {
  id: string;           
  iplCityId: string;     
  districtId: string; 
  iplDistrictId:string;    
  name: string;           
  displayName?: string;   
  isActive: boolean;        
  isDeleted: boolean;      
  createdBy?: string;     
  updatedBy?: string;     
  createdAt: Date;        
  updatedAt: Date;        
}
