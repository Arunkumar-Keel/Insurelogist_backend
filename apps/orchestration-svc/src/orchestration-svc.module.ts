import { Module } from '@nestjs/common';
import { ApiCallHandlerModule } from './handlers/api-call-handler/api-call-handler.module';
import { AppConfigModule } from '@app/config';
import { workFlowDictionaryModule } from './workFlow-Dictionary/workFlow-dictionary.module';
import { OrchestrationKeyValueCategoryModule } from './orchestration-key-value-category/orchestration-key-value-category.module';
import { AppLoggerModule } from '@app/shared/logger';
import { OrchestrationKeyValueStoreModule } from './orchestration-key-value-store/orchestration-key-value-store.module';
import { PrismaService } from './prisma/prisma.service';
import { WorkflowOrchestratorModule } from './orchestrator-module/orchestrator.module';
import { workFlowStepModule } from './workFlow-step/work-flow-step.module';
import { workFlowStepDepedencyModule } from './workFlow-stepDependency/workflow-step-depedency.module';
import { WorkflowStepFieldMappingModule } from './workflow-step-field-mapping/workflow-step-field-mapping.module';
import { WorkflowBindingModule } from './workflow-binding/workflow-binding.module';
import { StatusModule } from './status/status.module';
import { PrismaModule } from './prisma/prisma.module';
import { VaahanModule } from './handlers/vaahan-fetch-handler/vaahan.module';

@Module({
  imports: [
    ApiCallHandlerModule, AppConfigModule,
    workFlowDictionaryModule,
    OrchestrationKeyValueCategoryModule,
    AppLoggerModule,
    OrchestrationKeyValueStoreModule,
    WorkflowOrchestratorModule,
    workFlowStepModule,
    workFlowStepDepedencyModule,
    WorkflowStepFieldMappingModule,
    WorkflowBindingModule,
    StatusModule,
    PrismaModule,
    VaahanModule

  ],
  providers: [PrismaService],
})
export class OrchestrationModule { }
