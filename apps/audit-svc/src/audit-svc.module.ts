import { Module } from '@nestjs/common';
import { AuditSvcController } from './audit-svc.controller';
import { AuditSvcService } from './audit-svc.service';
import { AppConfigModule } from "@app/config";
import { LoggerModule } from "nestjs-pino";
import { PrismaModule } from './prisma/prisma.module';

@Module({
  imports: [LoggerModule.forRoot(), AppConfigModule,PrismaModule],
  controllers: [AuditSvcController],
  providers: [AuditSvcService],
})
export class AuditSvcModule {}
