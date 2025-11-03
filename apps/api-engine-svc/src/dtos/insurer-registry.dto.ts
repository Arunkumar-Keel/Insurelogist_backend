

export class CreateInsurerRegistryDto {
  gInsurerId: string;
  lastCheckedAt?: string;
  isActive?: boolean;
  createdBy?: string;
}

export class UpdateInsurerRegistryDto {
  gInsurerId?: string;
  lastCheckedAt?: string;
  isActive?: boolean;
  isDeleted?: boolean;
  updatedBy?: string;
}
