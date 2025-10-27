export class CreateInsurerVehBodyStyleDto {
  gInsurerId: string;
  mBodyStyleId: string;
  code: string;
  name: string;
  iBodyTypeId: string;
  isActive?: boolean;
  createdBy?: string;
}

export class UpdateInsurerVehBodyStyleDto {
  gInsurerId?: string;
  mBodyStyleId?: string;
  code?: string;
  name?: string;
  iBodyTypeId?: string;
  isActive?: boolean;
  updatedBy?: string;
}