

import { BusinessType } from '@prisma/client-motor';
export class CreatePreviousInsurerMasterDto {
  gInsurerId: string;
  gPrevInsId: string;
  code: string;
  prevInsurerName: string;
  businessType: BusinessType;
  isActive?: boolean;
  createdBy?: string;
}

export class UpdatePreviousInsurerMasterDto {
  gInsurerId?: string;
  gPrevInsId?: string;
  code?: string;
  prevInsurerName?: string;
  businessType?: BusinessType;
  isActive?: boolean;
  updatedBy?: string;
}