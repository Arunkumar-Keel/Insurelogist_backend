
export class CreateAuditLogDto {
  eventTypeId: bigint;
  entityId?: string;
  entityTypeId?:string;    
  actionDesc?: string;
  sourceService: string;
  severity?: string;
  performedBy?: string;
  performedByName?: string;
  performedRole?: string;
  performedOrgId?: string;
  requestId?: string;
  correlationId?: string;
  ipAddress?: string;
  userAgent?: string;
  deltaData?: any;
  fullBeforeData?: any;
  fullAfterData?: any;
  metadata?: any;
  status?: string;
}
