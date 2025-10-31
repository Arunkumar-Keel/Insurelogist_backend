import { Prisma } from "@prisma/client-api-engine";

export enum DataDirection {
  REQUEST = "request",
  RESPONSE = "response",
  BOTH = "both",
}

export interface FieldMapping {
  fieldId: string;
  iRegistryId: string;
  apiCategoryId: string;
  mappingConfig?: Prisma.JsonValue;
  externalFieldPath?: string;
  dataDirection: DataDirection;
  transformFnId?: string;
  version: string;
  isActive?: boolean;
}
