export class CreateInsurerModelDto {
  iplInsurerId: string;
  iplModelId: string;
  insurerModelId: string;
  name: string;
  insurerMakeId : string;
  active?: boolean;
}

export class UpdateInsurerModelDto {
  iplInsurerId: string;
  iplModelId: string;
  insurerModelId: string;
  name?: string;
  insurerMakeId? :string;
  active?: boolean;
}
