import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { PinoLogger } from 'nestjs-pino';
import { JsonValue } from '@prisma/client/runtime/library';

export interface AuditLogDto {
  userId?: string;
  action: string;
  entity: string;
  ip?: string;
  message?: JsonValue; 
  userAgent?: string;
}

@Injectable()
export class AuditLogUtil {
  constructor(
    private readonly prisma: PrismaService,
    private readonly logger: PinoLogger, 
  ) {}

  async log(data: AuditLogDto) {
    try {
      // Ensure message is never undefined
      const auditData = {
        ...data,
        message: data.message ?? {}, // default to empty object
      };

      await this.prisma.auditLog.create({ data: auditData });
      this.logger.info({ audit: auditData }, 'Audit log saved');
    } catch (err) {
      this.logger.error({ err, audit: data }, 'Failed to save audit log');
    }
  }
}
