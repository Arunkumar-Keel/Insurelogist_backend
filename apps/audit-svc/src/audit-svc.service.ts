import { Injectable } from '@nestjs/common';
import { InjectPinoLogger, PinoLogger } from 'nestjs-pino';
import { PrismaService } from './prisma/prisma.service';
import { RepositoryService } from '@app/shared/repositories/prisma.respository';
import { CreateAuditLogDto } from './dto/audit-log.dto';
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

      // Check if event type already exists or needs to be created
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

      // Check for duplicate audit log if necessary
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

      // Create new audit log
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
        `✅ Audit log created successfully: action=${action}, entityTypeId=${dto.entityTypeId}`,
      );

      return { message: 'Audit log created successfully', log };
    } catch (error) {
      this.logger.error(
        `❌ Failed to create audit log: ${error.message}`,
        { stack: error.stack },
      );
      throw error;
    }
  }
}
