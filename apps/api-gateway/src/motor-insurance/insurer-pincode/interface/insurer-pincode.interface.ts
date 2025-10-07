export interface InsurerPincodeValue {
  iplInsurerId: string;       
  iplPincodeId: string;        
  insurerCityId: string;       
  cityId: string;              
  insurerDistrictId: string;   
  districtId: string;          
  insurerStateId: string;      
  stateId: string;             
  insurerCountryId: string;    
  countryId: string;           
  pinCode: string;             
  active: boolean;             
  deleted: boolean;            
  createdBy?: string | null;   
  updatedBy?: string | null;   
  createdAt: Date;             
  updatedAt: Date;            
}
