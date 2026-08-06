import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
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
import { GrpcHealthModule } from '@app/shared/health-check/health-check.module';
import { ConfigService } from '@nestjs/config';
import { ConfigModule } from '@nestjs/config';
import { OrchestrationGrpcModule } from './orchestration-grpc/orchestration-grpc.module';
import { SchedulerModule } from './scheduler/scheduler.module';
import { WorkflowJourneyModule } from './workflow-journey/workflow-journey.module';

@Module({
  imports: [
    ScheduleModule.forRoot(),
    ApiCallHandlerModule,
    AppConfigModule,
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
    VaahanModule,
    SchedulerModule,
    WorkflowJourneyModule,
    GrpcHealthModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        port: Number(config.getOrThrow("GRPC_ORCHESTRATION_SVC_PORT")),
        serviceName: config.getOrThrow("GRPC_ORCHESTRATION_SVC_NAME"),
        // checkIntervalMs: config.get<number>("GRPC_CHECK_INTERVAL"),
        // maxFailures: config.get<number>("GRPC_MAX_FAILURES"),
        // timeoutMs: config.get<number>("GRPC_TIMEOUT"),
        // initialDelayMs: config.get<number>("GRPC_INITIAL_DELAY"),
      }),
    }),
    OrchestrationGrpcModule
  ],
  providers: [PrismaService],
})
export class OrchestrationModule {}
