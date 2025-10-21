
import { Prisma, IntegrationStatus, Environment } from '@prisma/client-api-engine';

export class CreateInsurerRegistryDto {
  gInsurerId: string;
  environment: Environment;
  integrationStatus: IntegrationStatus;
  lastCheckedAt?: string;
  notes?: string;
  onboardedAt?: string;
  active?: boolean;
  createdBy?: string;
}

export class UpdateInsurerRegistryDto {
  gInsurerId?: string;
  environment?: Environment;
  integrationStatus?: IntegrationStatus;
  lastCheckedAt?: string;
  notes?: string;
  onboardedAt?: string;
  active?: boolean;
  deleted?: boolean;
  updatedBy?: string;
}
