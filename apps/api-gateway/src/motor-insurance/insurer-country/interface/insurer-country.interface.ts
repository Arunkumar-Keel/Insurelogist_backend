export interface InsurerCountryValue {
  id: string;
  gInsurerId: string;
  gCountryId: string;
  code: string;
  name: string;
  countryCode: string;
  isActive?: boolean;
  createdBy?: string;
  updatedBy?: string;
  deletedBy?: string;
  createdAt: Date;
  updatedAt: Date;
  deletedAt?: Date | null;
}
