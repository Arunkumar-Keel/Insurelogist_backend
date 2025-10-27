export class CreateInsurerFinancerDto {
  gInsurerId: string;
  gFinancerId: string;
  code: string;
  name: string;
  isActive?: boolean;
  createdBy?: string;
}

export class UpdateInsurerFinancerDto {
  gInsurerId?: string;
  gFinancerId?: string;
  code?: string;
  name?: string;
  isActive?: boolean;
  updatedBy?: string;
}