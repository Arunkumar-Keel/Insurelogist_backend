export interface SchemaOverlay {
  id: string;
  baseSchemaId: string;
  iRegistryId: string;
  overlayName: string;
  overlayType:string;
  overlaySchema: Record<string, any>;
  effectiveFrom:string;
  effectiveTo:string;
  apiVersion: string;
  isActive?: boolean;
  createdBy?: string;
  createdAt?: Date;
  updatedAt?: Date;
}
