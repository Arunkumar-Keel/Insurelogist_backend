import { AuditSeverity, AuditStatus } from '@prisma/audit';

export class CreateAuditLogDto {
  entityTypeId:string;
  entityId?: string;
  actionDesc: string;
  sourceService: string;
  severity: AuditSeverity;
  performedBy: string;
  performedByName: string;
  performedRole: string;
  performedOrgId?: string;
  deltaData?: any;
  fullBeforeData?: any;
  fullAfterData?: any;
  metadata?: any;
  status: AuditStatus;
  requestId?:string;
  correlationId?:string;
  ipAddress?:string;
  userAgent?:string;
}