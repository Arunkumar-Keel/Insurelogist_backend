export interface AuditEventType {
  id: bigint;
  name: string;
  description?: string;
  createdBy?: string;
  isDeleted: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}
export interface AuditLog {
  id: bigint;
  eventTypeId: bigint;
  entityId?: string;
  entityTypeId?: string;
  eventCategory?:string;
  actionDesc?: string;
  sourceService?: string;
  severity?: string;
  performedBy?: string;
  performedByName?: string;
  performedRole?: string;
  performedOrgId?: string;
  requestId?: string;
  correlationId?: string;
  ipAddress?: string;
  userAgent?: string;
  deltaData?: Record<string, any> | null;
  fullBeforeData?: Record<string, any> | null;
  fullAfterData?: Record<string, any> | null;
  metadata?: Record<string, any> | null;
  status?: string;
  createdAt?: Date;
}
