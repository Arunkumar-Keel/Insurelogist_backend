export interface InsurerRegistryInterface {
  id: string;
  gInsurerId: string;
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
