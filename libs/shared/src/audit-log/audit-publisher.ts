import { Inject, Injectable } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { InjectPinoLogger, PinoLogger } from 'nestjs-pino';
import { CreateAuditLogDto, CreateThirdpartyAuditDto } from './dtos/audit-log.dto';

@Injectable()
export class AuditPublisher {
  constructor(
    @Inject('AUDIT_SERVICE') private readonly auditClient: ClientProxy,
    @InjectPinoLogger(AuditPublisher.name) private readonly logger: PinoLogger,
  ) {}

  async log(data: Partial<CreateAuditLogDto>) {
    try {
      const payload: CreateAuditLogDto = {
        entityTypeId: data.entityTypeId ?? 'unknown_type',
        entityId: data.entityId,
        eventCategory:data.eventCategory,
        actionDesc: data.actionDesc ?? 'UNKNOWN',
        sourceService: data.sourceService ?? 'master-management-svc',
        severity: data.severity ?? 'INFO',
        performedBy: data.performedBy ?? 'system',
        performedByName: data.performedByName ?? 'system',
        performedRole: data.performedRole ?? 'system',
        performedOrgId: data.performedOrgId,
        deltaData: data.deltaData ?? null,
        fullBeforeData: data.fullBeforeData ?? null,
        fullAfterData: data.fullAfterData ?? null,
        metadata: data.metadata ?? null,
        requestId: data.requestId,
        correlationId: data.correlationId,
        ipAddress: data.ipAddress,
        userAgent: data.userAgent,
        status: data.status ?? 'PENDING',
      };

      this.logger.debug({ payload }, 'Emitting audit log');

      await this.auditClient.connect();
      this.auditClient.emit('create_audit_log', payload);

      this.logger.info(
        { entityTypeId: payload.entityTypeId, action: payload.actionDesc },
        'Audit log emitted successfully',
      );
    } catch (error) {
      this.logger.error(
        { error },
        'Failed to emit audit log',
      );
    }
  }

  async logThirdparty(data: Partial<CreateThirdpartyAuditDto>) {
    try {
      const payload: CreateThirdpartyAuditDto = {
        partner: data.partner ?? 'UNKNOWN',
        partnerEndpoint: data.partnerEndpoint,
        requestId: data.requestId,
        correlationId: data.correlationId,
        referenceNumber: data.referenceNumber,
        sourceService: data.sourceService ?? 'orchestration-svc',
        method: data.method ?? 'POST',
        statusCode: data.statusCode,
        status: data.status ?? 'PENDING',
        durationMs: data.durationMs,
        requestHeaders: data.requestHeaders ?? undefined,
        requestPayload: data.requestPayload ?? undefined,
        responseHeaders: data.responseHeaders ?? undefined,
        responsePayload: data.responsePayload ?? undefined,
        errorMessage: data.errorMessage ?? undefined,
        retryCount: data.retryCount ?? 0,
      };

      this.logger.debug({ payload }, 'Emitting third-party audit log');

      await this.auditClient.connect();
      this.auditClient.emit('create_thirdparty_audit_log', payload);

      this.logger.info(
        { partner: payload.partner, endpoint: payload.partnerEndpoint },
        'Third-party audit log emitted successfully',
      );
    } catch (error) {
      this.logger.error(
        { error },
        'Failed to emit third-party audit log',
      );
    }
  }
}
