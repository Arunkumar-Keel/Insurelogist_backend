import { Injectable } from '@nestjs/common';
import { InjectPinoLogger, PinoLogger } from 'nestjs-pino';
import { PrismaService } from './prisma/prisma.service';
import { RepositoryService } from '@app/shared/repositories/prisma.respository';
import { CreateAuditLogDto, CreateThirdpartyAuditDto } from './dto/audit-log.dto';
import { AuditEventType, AuditLog } from './interface/audit-svc.interface';

@Injectable()
export class AuditSvcService {
  private readonly repo: RepositoryService;

  constructor(
    private readonly prisma: PrismaService,
    @InjectPinoLogger(AuditSvcService.name)
    private readonly logger: PinoLogger,
  ) {
    this.repo = new RepositoryService(prisma);
  }

  async createAuditLog(dto: CreateAuditLogDto) {
    try {
      const action = dto.actionDesc?.toUpperCase() || 'UNKNOWN';
      let eventTypeId = dto.eventTypeId;

      if (!eventTypeId) {
        const eventTypeName = action;

        let eventType = await this.repo.findFirst<AuditEventType>('auditEventType', {
          name: eventTypeName,
          isDeleted: false,
        });

        if (!eventType) {
          this.logger.warn(`Event type '${eventTypeName}' not found, creating automatically...`);

          const createdEventType = await this.repo.create<AuditEventType, Partial<AuditEventType>>(
            'auditEventType',
            {
              name: eventTypeName,
              description: `Auto-created event type for ${action}`,
              createdBy: dto.performedBy ?? 'system',
              isDeleted: false,
            },
          );

          eventTypeId = createdEventType.id;
        } else {
          eventTypeId = eventType.id;
        }
      }

      const existingLog = await this.repo.findFirst<AuditLog>('auditLog', {
        entityId: dto.entityId,
        entityTypeId: dto.entityTypeId,
        actionDesc: dto.actionDesc,
      });

      if (existingLog) {
        this.logger.warn(
          `Audit log already exists for action=${action}, entityId=${dto.entityId}, entityTypeId=${dto.entityTypeId}`,
        );
        throw new Error('Audit log already exists for this entity and action.');
      }

      const log = await this.repo.create<AuditLog, Partial<AuditLog>>('auditLog', {
        eventTypeId: BigInt(eventTypeId),
        entityId: dto.entityId,
        entityTypeId: dto.entityTypeId,
        actionDesc: dto.actionDesc,
        sourceService: dto.sourceService,
        severity: dto.severity,
        performedBy: dto.performedBy,
        performedByName: dto.performedByName,
        performedRole: dto.performedRole,
        performedOrgId: dto.performedOrgId,
        requestId: dto.requestId,
        correlationId: dto.correlationId,
        ipAddress: dto.ipAddress,
        userAgent: dto.userAgent,
        deltaData: dto.deltaData,
        fullBeforeData: dto.fullBeforeData,
        fullAfterData: dto.fullAfterData,
        metadata: dto.metadata,
        status: dto.status,
      });

      this.logger.info(
        ` Audit log created successfully: action=${action}, entityTypeId=${dto.entityTypeId}`,
      );

      return { message: 'Audit log created successfully', log };
    } catch (error) {
      this.logger.error(
        ` Failed to create audit log: ${error.message}`,
        { stack: error.stack },
      );
      throw error;
    }
  }
  async createThirdpartyAuditLog(dto: CreateThirdpartyAuditDto) {
  try {
    const log = await this.repo.create('thirdpartyAudit', {
      partner: dto.partner,
      partnerEndpoint: dto.partnerEndpoint,
      requestId: dto.requestId,
      correlationId: dto.correlationId,
      sourceService: dto.sourceService,
      method: dto.method,
      statusCode: dto.statusCode,
      status: dto.status,
      durationMs: dto.durationMs,
      requestHeaders: dto.requestHeaders,
      requestPayload: dto.requestPayload,
      responseHeaders: dto.responseHeaders,
      responsePayload: dto.responsePayload,
      errorMessage: dto.errorMessage,
      retryCount: dto.retryCount ?? 0,
      createdAt: new Date(),
    });

    this.logger.info({
      action: 'CREATE_THIRDPARTY_AUDIT_SUCCESS',
      partner: dto.partner,
      sourceService: dto.sourceService,
    });

    return { message: 'Third-party audit log created successfully', log };
  } catch (error) {
    this.logger.error({
      action: 'CREATE_THIRDPARTY_AUDIT_FAILED',
      message: error.message,
      stack: error.stack,
    });
    throw error;
  }
}

}
