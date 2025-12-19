export interface ProductEnvironment {
  envId: string;
  environmentId: string;
  integrationStatusId: string;
  onboardedAt?: string;
  notes?: string;
  isActive: boolean;
  createdBy?: string;
  updatedBy?: string;
  deletedBy?: string;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string;
}

/**
 * Interface for product configuration within an insurer registry
 */
export interface ProductConfig {
  productId: string;
  gLobId: string;
  gProductId: string;
  gSubProductId?: string;
  gVehicleCategoryId?: string;
  isActive: boolean;
  environments: ProductEnvironment[];
  createdBy?: string;
  updatedBy?: string;
  deletedBy?: string;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string;
}

/**
 * Main interface for Insurer Registry
 * Represents an insurer with multiple product configurations
 */
export interface InsurerRegistryInterface {
  id: string;
  gInsurerId: string;
  lastCheckedAt?: string;
  isActive: boolean;
  isDeleted: boolean;
  products: ProductConfig[];
  createdBy?: string;
  updatedBy?: string;
  deletedBy?: string;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string;
}

/**
 * Response type for list operations
 */
export interface InsurerRegistryListResponse {
  insurer_registries: InsurerRegistryInterface[];
  total_count: number;
  page: number;
  page_size: number;
}

/**
 * Response type for delete operations
 */
export interface InsurerRegistryDeleteResponse {
  success: boolean;
  deletedCount: number;
  failedIds: string[];
}