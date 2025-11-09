export enum AuditStatus {
  PENDING = 'PENDING',
  PROCESSED = 'PROCESSED',
  ARCHIVE = 'ARCHIVE',
}

export enum AuditSeverity {
  INFO = 'INFO',
  WARN = 'WARN',
  ERROR = 'ERROR',
}

export enum AuditEventCategory {
  DOMAIN = 'DOMAIN',
  SECURITY = 'SECURITY',
}
