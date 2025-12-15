export interface Lead {
  firstName: string;
  lastName: string;
  dateOfBirth?: string; 
  sourceTypeId: string;
  pospId: string;
  statusId: string;
  gProductId: string;
  gSubProductId: string;
  dispositionId?: string;
  remarks?: string;

  contacts: Contact[];
  addresses: Address[];

  isActive?: boolean;
}

export interface Contact {
  contactType: string;      
  contactValue: string;     
  countryCode?: string;     
  isPrimary?: boolean;     
}
export interface Address {
  addressType: string;   
  line1: string;
  line2?: string;
  city: string;
  district?: string;
  state: string;
  country: string;
  pincode: string;
  landmark?: string;
  isPrimary?: boolean;
}


export interface ListLead {
  page: number;
  limit: number;
  filters?: Record<string, any>;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  searchTerm?: string;
  dropdown?: boolean;
}