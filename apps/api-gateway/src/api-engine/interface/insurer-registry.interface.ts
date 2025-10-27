export interface InsurerRegistryInterface {
  id: string;
  gInsurerId: string;
  environment: number;
  integrationStatus: number;
  lastCheckedAt?: string;
  notes?: string;
  onboardedAt?: string;
  active: boolean;
  deleted: boolean;
  createdBy?: string;
  updatedBy?: string;
  deletedBy?: string;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string;
}
