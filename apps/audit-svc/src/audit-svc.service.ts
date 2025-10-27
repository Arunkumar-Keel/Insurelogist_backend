import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from './prisma/prisma.service';
import { CreateAuditLogDto } from './dto/audit-log.dto';

@Injectable()
export class AuditSvcService {
  private readonly logger = new Logger(AuditSvcService.name);

  constructor(private prisma: PrismaService) {}

   async createAuditLog(dto: CreateAuditLogDto) {
    try {
      const action = dto.actionDesc?.toUpperCase() || 'UNKNOWN';
      let eventTypeId = dto.eventTypeId;

      if (!eventTypeId) {
        const eventTypeName = action;

        let eventType = await this.prisma.auditEventType.findFirst({
          where: {
            name: eventTypeName,
            isDeleted: false,
          },
        });

        if (!eventType) {
          this.logger.warn(`Creating missing event type: ${eventTypeName}`);
          eventType = await this.prisma.auditEventType.create({
            data: {
              name: eventTypeName,
              description: `Auto-created event type for ${action}`,
              createdBy: dto.performedBy ?? 'system',
            },
          });
        }

        eventTypeId = eventType.id;
      }

      const log = await this.prisma.auditLog.create({
        data: {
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
        },
      });

      this.logger.log(` Audit log created for action=${action}, entityTypeId=${dto.entityTypeId}`);
      return { message: 'Audit log created successfully', log };
    } catch (error) {
      this.logger.error(`Failed to create audit log: ${error.message}`, error);
      throw error;
    }
  }

}
