import { Module } from '@nestjs/common';
import { OrchestrationSvcController } from './orchestration-svc.controller';
import { OrchestrationSvcService } from './orchestration-svc.service';
import { ApiCallHandlerModule } from './handlers/api-call-handler/modules/api-call-handler.module';
import { AppConfigModule } from '@app/config';
import { TransformModule } from './handlers/transform.module';
import { workFlowDictionaryModule } from './workFlow-Dictionary/workFlow-dictionary.module';
import { OrchestrationKeyValueCategoryModule } from './orchestration-key-value-category/orchestration-key-value-category.module';
import { AppLoggerModule } from '@app/shared/logger';
import { OrchestrationKeyValueStoreModule } from './orchestration-key-value-store/orchestration-key-value-store.module';
import { WorkflowStepFieldMappingModule } from './workflow-step-field-mapping/workflow-step-field-mapping.module';
import { WorkflowBindingModule } from './workflow-binding/workflow-binding.module';
import { workFlowStepModule } from './workFlow-step/work-flow-step.module';

@Module({
  imports: [ApiCallHandlerModule, AppConfigModule,TransformModule,workFlowDictionaryModule,OrchestrationKeyValueCategoryModule,AppLoggerModule,OrchestrationKeyValueStoreModule,WorkflowStepFieldMappingModule,WorkflowBindingModule,workFlowStepModule
  ],
  controllers: [OrchestrationSvcController],
  providers: [OrchestrationSvcService],
})
export class OrchestrationModule { }
