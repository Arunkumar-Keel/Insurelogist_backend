export enum OverlayType {
  ADD = 'add',
  OVERRIDE = 'override',
  REMOVE = 'remove',
}

export class CreateFormOverlayDto {
  blueprintId: string;
  iRegistryId: string;
  overlaySchema: Record<string, any>;
  overlayUiSchema?: Record<string, any>;
  apiVersion: string;
  overlayType?: OverlayType;
  isActive?: boolean;
  createdBy?: string;
  createdAt?: string;  
  updatedAt?: string;   
}

export class UpdateFormOverlayDto {
  overlaySchema?: Record<string, any>;
  overlayUiSchema?: Record<string, any>;
  apiVersion?: string;
  overlayType?: OverlayType;
  isActive?: boolean;
  updatedBy?: string;
  updatedAt?: string;  
}
