export interface InsurerRegistryInterface {
  id: string;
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
  isActive: boolean;
  deleted: boolean;
  createdBy?: string;
  updatedBy?: string;
  deletedBy?: string;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string;
}
