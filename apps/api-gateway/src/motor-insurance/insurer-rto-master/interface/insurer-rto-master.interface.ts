export interface InsurerRtoValueInterface {
  id: string;
  gInsurerId: string;
  mRtoId: string;
  code: string;
  rtoCode: string;
  rtoName: string;
  iRtoRegionId?: string;
  iRtoZoneId?: string;
  iCityId?: string;
  isActive?: boolean;
  isDeleted?: boolean;
  createdBy?: string;
  updatedBy?: string;
  deletedBy?: string;
  createdAt: Date;
  updatedAt: Date;
  deletedAt?: Date;
}
