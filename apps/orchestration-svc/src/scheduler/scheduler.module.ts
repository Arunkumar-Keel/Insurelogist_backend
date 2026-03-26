// apps/orchestration-svc/src/scheduler/scheduler.module.ts

import { Module } from '@nestjs/common';
import { KeyRotationJob } from './jobs/key-rotation.job';
import { ScheduledJobService } from './services/scheduled-job.service';
import { SchedulerService } from './scheduler.service';
import { HybridEncryptionModule } from '../auth/hybrid-encryption/hybrid-encryption.module';
import { PrismaModule } from '../prisma/prisma.module';


@Module({
  imports: [
    HybridEncryptionModule, 
    PrismaModule,            
  ],
  providers: [
    SchedulerService,         
    KeyRotationJob,            // Generic key rotation job
    ScheduledJobService,       // Job management service
  ],
  exports: [
    SchedulerService,
    ScheduledJobService,
  ],
})
export class SchedulerModule {}