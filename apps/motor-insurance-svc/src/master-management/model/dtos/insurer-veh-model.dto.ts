export class CreateInsurerModelDto {
  gInsurerId: string;
  mModelId: string;
  code: string;
  name: string;
  iMakeId: string;
  isActive?: boolean;
  createdBy?: string;
}

export class UpdateInsurerModelDto {
  gInsurerId?: string;
  mModelId?: string;
  code?: string;
  name?: string;
  iMakeId?: string;
  isActive?: boolean;
}