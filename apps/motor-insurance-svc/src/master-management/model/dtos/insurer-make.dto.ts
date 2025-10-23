export class CreateInsurerMakeDto {
  gInsurerId: string;
  mMakeId: string;
  code: string;
  name: string;
  isActive?: boolean;
}

export class UpdateInsurerMakeDto {
  gInsurerId?: string;
  mMakeId?: string;
  code?: string;
  name?: string;
  isActive?: boolean;
}