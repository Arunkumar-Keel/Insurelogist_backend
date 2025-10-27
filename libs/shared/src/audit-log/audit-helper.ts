import { Inject, Injectable, Logger } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { CreateAuditLogDto } from './dtos/audit-log.dto';
import { AuditSeverity, AuditStatus } from '@prisma/audit';

@Injectable()
export class AuditHelper {
  private readonly logger = new Logger(AuditHelper.name);

  constructor(
    @Inject('AUDIT_SERVICE') private readonly auditClient: ClientProxy,
  ) {}

  async log(data: Partial<CreateAuditLogDto>) {
    try {
      const payload: CreateAuditLogDto = {
        entityTypeId: data.entityTypeId ?? 'unknown_type',
        entityId: data.entityId,
        actionDesc: data.actionDesc ?? 'UNKNOWN',
        sourceService: data.sourceService ?? 'master-service',
        severity: data.severity ?? AuditSeverity.INFO,
        performedBy: data.performedBy ?? 'system',
        performedByName: data.performedByName ?? 'System User',
        performedRole: data.performedRole ?? 'system',
        performedOrgId: data.performedOrgId,
        deltaData: data.deltaData ?? null,
        fullBeforeData: data.fullBeforeData ?? null,
        fullAfterData: data.fullAfterData ?? null,
        metadata: data.metadata ?? null,
        requestId: data.requestId ?? undefined,
        correlationId: data.correlationId ?? undefined,
        ipAddress: data.ipAddress ?? undefined,
        userAgent: data.userAgent ?? undefined,
        status: data.status ?? AuditStatus.PENDING,
      };

      this.logger.debug(`Emitting audit log: ${JSON.stringify(payload)}`);

      await this.auditClient.connect();
      this.auditClient.emit('create_audit_log', payload);

      this.logger.log(
        `Audit log emitted for entityTypeId=${payload.entityTypeId}, action=${payload.actionDesc}`,
      );
    } catch (error) {
      this.logger.error(` Failed to emit audit log: ${error.message}`, error);
    }
  }
}
