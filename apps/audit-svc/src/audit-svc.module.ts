import { Module } from '@nestjs/common';
import { AuditSvcController } from './audit-svc.controller';
import { AuditSvcService } from './audit-svc.service';
import { AppConfigModule } from "@app/config";
import { LoggerModule } from "nestjs-pino";
import { PrismaService } from './prisma/prisma.service';

@Module({
  imports: [LoggerModule.forRoot(), AppConfigModule],
  controllers: [AuditSvcController],
  providers: [AuditSvcService, PrismaService],
})
export class AuditSvcModule {}
