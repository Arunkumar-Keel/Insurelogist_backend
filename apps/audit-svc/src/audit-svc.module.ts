import { Module } from '@nestjs/common';
import { AuditSvcController } from './audit-svc.controller';
import { AuditSvcService } from './audit-svc.service';

@Module({
  imports: [],
  controllers: [AuditSvcController],
  providers: [AuditSvcService],
})
export class AuditSvcModule {}
