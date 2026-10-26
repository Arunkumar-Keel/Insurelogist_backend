import { PartialType } from '@nestjs/mapped-types';

export class CreateInsurerRtoDto {  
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


export class UpdateInsurerRtoDto extends PartialType(CreateInsurerRtoDto) {}

