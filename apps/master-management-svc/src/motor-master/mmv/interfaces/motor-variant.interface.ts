export interface VehicleVariant {
  id: string;                     
  name: string;                   
  motorCategoryId: string;       
  motorModelId: string;           
  fuelTypeId: string;            
  bodyTypeId: string;  
   bodyStyleId? :string ;        
  engineCapacity: number;         
  seatCapacity: number;           
  carryingCapacity: number;       
  iibCode: number;                
  wheels: number;                
  launchYear?: number;            
  normalizedMmv?: string;         
  isActive: boolean;              
  isDeleted: boolean;             
  createdBy?: string;             
  updatedBy?: string;             
  createdAt: Date;                
  updatedAt: Date;                
}
