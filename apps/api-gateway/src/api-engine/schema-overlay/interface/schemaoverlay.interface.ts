export interface SchemaOverlay {
  id: string;
  baseSchemaId: string;
  iRegistryId: string;
  overlayName: string;
  priority:number;
  overlayTypeId:string;
  overlaySchema: Record<string, any>;
  effectiveFrom:string;
  effectiveTo:string;
  apiVersion: string;
  isActive?: boolean;
  createdBy?: string;
  createdAt?: Date;
  updatedAt?: Date;
}
