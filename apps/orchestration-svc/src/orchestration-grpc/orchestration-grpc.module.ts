import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { ApiCallHandlerModule } from '../handlers/api-call-handler/api-call-handler.module';
import { StatusModule } from '../status/status.module';

// Services
import { WorkflowStepExecutionController } from './workflow-step-execution.controller';
import { WorkflowStepExecutionService } from './workflow-step-execution.service';
import { VaahanModule } from '../handlers/vaahan-fetch-handler/vaahan.module';
import { GrpcModule } from '@app/shared';
import { WorkflowOrchestratorModule } from '../orchestrator-module/orchestrator.module';

// Controllers

@Module({
  imports: [
    PrismaModule,
    ApiCallHandlerModule, 
    StatusModule,
    VaahanModule,
    GrpcModule,
    WorkflowOrchestratorModule,
  ],
  controllers: [
    WorkflowStepExecutionController,
  ],
  providers: [
    WorkflowStepExecutionService,
  ],
  exports: [
    WorkflowStepExecutionService,
  ],
})
export class OrchestrationGrpcModule {}