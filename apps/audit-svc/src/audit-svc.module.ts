import { Module } from '@nestjs/common';
import { AuditSvcController } from './audit-svc.controller';
import { AuditSvcService } from './audit-svc.service';
import { PrismaService } from './prisma/prisma.service';

@Module({
  imports: [],
  controllers: [AuditSvcController],
  providers: [AuditSvcService,PrismaService],
})
export class AuditSvcModule {}
