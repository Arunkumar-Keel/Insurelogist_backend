import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { ApiCallHandlerModule } from '../handlers/api-call-handler/api-call-handler.module';
import { StatusModule } from '../status/status.module';

// Services
import { StepExecutorService } from '../orchestrator-module/step-executor.service';
import { WorkflowStepExecutionController } from './workflow-step-execution.controller';
import { WorkflowStepExecutionService } from './workflow-step-execution.service';
import { VaahanModule } from '../handlers/vaahan-fetch-handler/vaahan.module';
import { PrepareContextHandler } from '../handlers/prepare-context-handler/prepare-context-handler.service';
import { StoreDomainRecordHandler } from '../handlers/store-domain-record-handler/store-domain-record-handler.service';
import { UpdateDomainRecordHandler } from '../handlers/update-domain-record-handler/update-domain-record-handler.service';
import { GrpcModule } from '@app/shared';
import { ProposalValidationHandler } from '../handlers/proposal-validation-handler/proposal-validation-handler.service';
import { FormLoaderHandler } from '../handlers/form-loader-handler/form-loader-handler.service';

// Controllers

@Module({
  imports: [
    PrismaModule,
    ApiCallHandlerModule, 
    StatusModule,
    VaahanModule,
    GrpcModule
  ],
  controllers: [
    WorkflowStepExecutionController,
  ],
  providers: [
    WorkflowStepExecutionService,
    StepExecutorService, 
    PrepareContextHandler,
    StoreDomainRecordHandler,
    UpdateDomainRecordHandler,
    ProposalValidationHandler,
    FormLoaderHandler, 
  ],
  exports: [
    WorkflowStepExecutionService,
  ],
})
export class OrchestrationGrpcModule {}