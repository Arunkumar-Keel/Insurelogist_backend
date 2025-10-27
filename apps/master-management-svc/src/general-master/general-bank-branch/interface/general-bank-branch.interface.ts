export interface Branch {
  id: string;
  bankId: string;
  name: string;
  code: string;
  isActive: boolean;
  isDeleted?:boolean;
  updatedAt?:Date
}
    
export interface Address {
  id: string;
  addressLine1: string;
  addressLine2?: string;
  landmark?: string;
  pincodeId: string;
  cityId: string;
  latitude?: number;
  longitude?: number;
  createdBy: string;
  updatedAt?:Date;
}

export interface Entity {
  id: string;
  name: string;
  description: string;
  isActive: boolean;
  isDeleted:boolean;
}

export interface AddressMapping {
  id: string;
  addressId: string;      
  entityId: string;      
  entityTypeId: string;   
  isDeleted?: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface Contact {
  id?: string;
  entityId: string;
  entityTypeId: string;
  value: string;
  contactType: string;
  primary: boolean;
  isActive: boolean;
  isDeleted?:boolean;
  updatedAt?:Date
}