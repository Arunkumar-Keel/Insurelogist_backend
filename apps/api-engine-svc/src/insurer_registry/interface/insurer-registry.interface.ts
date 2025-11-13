export class InsurerRegistry{
  id:string;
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
  isDeleted?:boolean
}