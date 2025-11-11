
export enum OverlayType {
  ADD = 'add',
  OVERRIDE = 'override',
  REMOVE = 'remove',
}
export interface FormOverlay {
  id: string;
  blueprintId: string;
  iRegistryId: string;
  overlaySchema: Record<string, any>;
  overlayUiSchema?: Record<string, any> | null;
  apiVersion: string;
  overlayType?: OverlayType | null;
  isActive: boolean;
  isDeleted: boolean;
  createdBy?: string | null;
  updatedBy?: string | null;
  deletedBy?: string | null;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string | null;
}