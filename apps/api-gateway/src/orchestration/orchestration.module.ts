import { Module } from "@nestjs/common";
import { TransformModule } from "./transform/transform.module";
import { WorkFlowDictionaryModule } from "./workFlow-dictionary/workFlow-dictionary.module";
import { OrchestrationKeyValueStoreModule } from "./orchestration-key-value-store/orchestration-key-value-store.module";
import { OrchestrationKeyValueCategoryModule } from "./orchestration-key-value-category/orchestration-key-value-category.module";
import { WorkflowStepFieldMappingModule } from "./workflow-step-field-mapping/workflow-step-field-mapping.module";
import { WorkflowBindingModule } from "./workflow-binding/workflow-binding.module";
import { WorkFlowStepsModule } from "./workFlow-steps/workFlow-steps.module";
import { WorkFlowStepDependencyModule } from "./workFlow-stepDependency/workflow-step-dependency.module";
import { StatusModule } from "./status/status.module";
import { WorkFlowOrchestratorModule } from "./orchestrator/workFlowOrchestrator.module";
import { VaahanModule } from "./vaahan/vaahan.module";
import { SchedulerModule } from "./scheduler/scheduler.module";
import { WebhookModule } from "./webhook/webhook.module";
import { WorkflowJourneyGatewayModule } from "./workflow-journey/workflow-journey.module";

@Module({
  imports: [    
    TransformModule,
    WorkFlowDictionaryModule,
    OrchestrationKeyValueStoreModule,
    OrchestrationKeyValueCategoryModule,
    WorkflowStepFieldMappingModule,
    WorkflowBindingModule,
    WorkFlowStepsModule,
    WorkFlowStepDependencyModule,
    StatusModule,
    WorkFlowOrchestratorModule,
    VaahanModule,
    SchedulerModule,
    WebhookModule,
    WorkflowJourneyGatewayModule
  ],
})
export class OrchestrationModule {}
