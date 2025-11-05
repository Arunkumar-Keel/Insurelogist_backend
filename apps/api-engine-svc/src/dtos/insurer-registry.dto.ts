

export class CreateInsurerRegistryDto {
  gInsurerId: string;
  gLobId : string;
  gProductId? : string;
  gSubProductId? : string;
  gVehicleCategoryId? : string;
  environment? : string;
  integrationStatus?:string;
  onboardedAt? : string
  notes? : string;
  lastCheckedAt?: string;
  isActive?: boolean;
  createdBy?: string;
}

export class UpdateInsurerRegistryDto {
  gInsurerId?: string;
  gLobId? : string;
   gProductId? : string;
  gSubProductId? : string;
  gVehicleCategoryId? : string;
  environment? : string;
  integrationStatus?:string;
  onboardedAt? : string
  notes? : string;
  lastCheckedAt?: string;
  isActive?: boolean;
  isDeleted?: boolean;
  updatedBy?: string;
}
