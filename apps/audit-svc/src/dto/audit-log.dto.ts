
export class CreateAuditLogDto {
  eventTypeId: bigint;
  entityId?: string;
  eventCategory?: string;
  entityTypeId?: string;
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


export class CreateThirdpartyAuditDto {
  partner: string;
  partnerEndpoint?: string;
  requestId?: string;
  correlationId?: string;
  referenceNumber?: string;   // optional but recommended for tracking
  sourceService: string;
  method?: string;
  statusCode?: number;
  status?: string;
  durationMs?: number;
  requestHeaders?: any;
  requestPayload?: string;
  responseHeaders?: any;
  responsePayload?: string;
  errorMessage?: string;
  retryCount?: number;
}

