import { Prisma } from "@prisma/client-api-engine";

export enum SchemaType {
  REQUEST = 'request',
  RESPONSE = 'response',
  NOTIFICATION = 'notification',
}

export enum CompatibilityMode {
  BACKWARD = 'backward',
  FORWARD = 'forward',
  FULL = 'full',
  NONE = 'none',
}

export interface SchemaBase {
  id?: string;
  name: string;
  lobId: string;
  apiCategoryId?: string | null;
  schemaType: SchemaType;
  version: string;
  jsonSchema: Prisma.JsonValue;
  compatibilityMode?: CompatibilityMode;
  effectiveFrom: string | Date;
  effectiveTo?: string | Date | null;
  isActive?: boolean;
  isDeleted?: boolean;
  createdBy?: string | null;
  updatedBy?: string | null;
  deletedBy?: string | null;
  createdAt?: string | Date;
  updatedAt?: string | Date;
  deletedAt?: string | Date | null;
}
