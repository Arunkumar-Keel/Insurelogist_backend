export interface VehicleMake {
  iplMakeId: string;
  name: string;
  logo?: string;  
  motorCategoryId?: string;
  active: boolean;
}

export interface MotorMake {
  id: string;                  
  name?: string; 
  logo?: string;       
  motorCategoryId?: string;         
  isActive: boolean;          
  isDeleted: boolean;          
  createdBy?: string;          
  updatedBy?: string;          
  createdAt?: Date;           
  updatedAt?: Date;           

}

export interface MotorModel {
  id: string;
  name: string;
  motorCategoryId: string;
  motorMakeId: string;
  isActive: boolean;
  isDeleted: boolean;
  createdBy?: string | null;
  updatedBy?: string | null;
  deletedBy?: string | null;
  createdAt: Date;
  updatedAt: Date;
  deletedAt?: Date | null;
}
