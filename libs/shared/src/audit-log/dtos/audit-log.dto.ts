
export class CreateAuditLogDto {
  entityTypeId:string;
  entityId?: string;
  eventCategory?:string;
  actionDesc: string;
  sourceService: string;
  severity: string;
  performedBy: string;
  performedByName: string;
  performedRole: string;
  performedOrgId?: string;
  deltaData?: any;
  fullBeforeData?: any;
  fullAfterData?: any;
  metadata?: any;
  status: string;
  requestId?:string;
  correlationId?:string;
  ipAddress?:string;
  userAgent?:string;
}