export interface EntityType {
      id: string;
  name: string;
  code?: string;
  description?: string;
  isActive?: boolean;
}

export interface RequestMetadata {
  requestId?: string;
  correlationId?: string;
  ipAddress?: string;
  userAgent?: string;
  createdBy?: string;
  updatedBy?: string;
  additional?: Record<string, string>;
}
