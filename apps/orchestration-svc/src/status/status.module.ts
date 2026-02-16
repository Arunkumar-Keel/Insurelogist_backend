import { Module } from '@nestjs/common';
import { StatusService } from './status.service';
import { StatusController } from './status.controller';
import { AuditModule } from '@app/shared/audit-log/audit.module';
import { WorkflowErrorMapper } from './mappers/workflow-error.mapper';

@Module({
  imports:[AuditModule],
  controllers: [StatusController],
  providers: [StatusService, WorkflowErrorMapper],
   exports: [StatusService]
})
export class StatusModule {}
