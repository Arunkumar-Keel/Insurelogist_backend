export class CreateInsurerVehBodyTypeDto {
  gInsurerId: string;
  mBodyTypeId: string;
  code: string;
  name: string;
  isActive?: boolean;
  createdBy?: string;
}

export class UpdateInsurerVehBodyTypeDto {
  gInsurerId: string;
  mBodyTypeId?: string;
  code: string;
  name?: string;
  isActive?: boolean;
  updatedBy?: string;
}
