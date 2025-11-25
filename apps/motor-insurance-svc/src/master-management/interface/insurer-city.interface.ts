export interface CityValue {
  id: string;
  gInsurerId: string;
  gCityId: string;
  code: string;
  name: string;
  iDistrictId: string;
  isActive?: boolean;
  isDeleted?: boolean;
  createdBy?: string;
  updatedBy?: string;
  deletedBy?: string;
  createdAt: Date;
  updatedAt: Date;
  deletedAt?: Date;
}