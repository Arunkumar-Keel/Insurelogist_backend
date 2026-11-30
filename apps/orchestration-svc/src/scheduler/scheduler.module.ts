// apps/orchestration-svc/src/scheduler/scheduler.module.ts

import { Module } from '@nestjs/common';
import { KeyRotationJob } from './jobs/key-rotation.job';
import { SessionKeyCleanupJob } from './jobs/session-key-cleanup.job';
import { PaymentReconciliationJob } from './jobs/payment-reconciliation.job';
import { ScheduledJobService } from './services/scheduled-job.service';
import { SchedulerService } from './scheduler.service';
import { HybridEncryptionModule } from '../auth/hybrid-encryption/hybrid-encryption.module';
import { PrismaModule } from '../prisma/prisma.module';
import { SchedulerGrpcController } from './scheduler.controller';
import { GrpcModule } from '@app/shared';
import { GrpcValidationModule } from '@app/shared/grpc/validation/grpc-validation.module';
import { ApiCallHandlerModule } from '../handlers/api-call-handler/api-call-handler.module';
import { WorkflowOrchestratorModule } from '../orchestrator-module/orchestrator.module';

@Module({
  imports: [
    HybridEncryptionModule,
    PrismaModule,
    GrpcModule,
    GrpcValidationModule,
    ApiCallHandlerModule,
    WorkflowOrchestratorModule,
  ],
  providers: [
    SchedulerService,
    KeyRotationJob,
    SessionKeyCleanupJob,
    PaymentReconciliationJob,
    ScheduledJobService,
  ],
  exports: [
    SchedulerService,
    ScheduledJobService,
    PaymentReconciliationJob,
  ],
  controllers: [SchedulerGrpcController],
})
export class SchedulerModule { }