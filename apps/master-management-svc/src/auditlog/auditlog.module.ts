import { Module } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { LoggerModule } from 'nestjs-pino';
import { AuditLogUtil } from './auditlog';

@Module({
  imports: [LoggerModule.forRoot()],
  providers: [AuditLogUtil, PrismaService],
  exports: [AuditLogUtil],
})
export class AuditLogModule {}