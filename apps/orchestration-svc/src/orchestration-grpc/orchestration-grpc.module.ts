import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { ApiCallHandlerModule } from '../handlers/api-call-handler/api-call-handler.module';
import { StatusModule } from '../status/status.module';

// Services
import { StepExecutorService } from '../orchestrator-module/step-executor.service';
import { WorkflowStepExecutionController } from './workflow-step-execution.controller';
import { WorkflowStepExecutionService } from './workflow-step-execution.service';
import { VaahanModule } from '../handlers/vaahan-fetch-handler/vaahan.module';

// Controllers

@Module({
  imports: [
    PrismaModule,
    ApiCallHandlerModule, 
    StatusModule,
    VaahanModule
  ],
  controllers: [
    WorkflowStepExecutionController,
  ],
  providers: [
    WorkflowStepExecutionService,
    StepExecutorService, 
  ],
  exports: [
    WorkflowStepExecutionService,
  ],
})
export class OrchestrationGrpcModule {}