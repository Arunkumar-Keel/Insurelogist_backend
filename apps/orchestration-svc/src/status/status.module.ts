import { Module } from '@nestjs/common';
import { StatusService } from './status.service';
import { StatusController } from './status.controller';
import { AuditModule } from '@app/shared/audit-log/audit.module';
import { WorkflowErrorMapper } from './mappers/workflow-error.mapper';
import { WorkflowExecutorService } from '../orchestrator-module/WorkflowExecutor.service';
import { WorkflowOrchestratorModule } from '../orchestrator-module/orchestrator.module';
import { GrpcValidationModule } from '@app/shared/grpc/validation/grpc-validation.module';

@Module({
  imports: [AuditModule, WorkflowOrchestratorModule, GrpcValidationModule],
  controllers: [StatusController],
  providers: [StatusService, WorkflowErrorMapper],
  exports: [StatusService]
})
export class StatusModule {}
