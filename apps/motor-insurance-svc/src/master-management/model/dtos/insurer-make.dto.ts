export class CreateInsurerMakeDto {
  iplInsurerId: string;
  iplMakeId: string;
  insurerMakeId: string;
  name: string;
  active?: boolean;
}

export class UpdateInsurerMakeDto {
  iplInsurerId: string;
  iplMakeId: string;
  insurerMakeId: string;
  name?: string;
  active?: boolean;
}
