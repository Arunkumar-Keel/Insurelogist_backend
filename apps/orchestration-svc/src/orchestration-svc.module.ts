  import { Module } from '@nestjs/common';
  import { ApiCallHandlerModule } from './handlers/api-call-handler/modules/api-call-handler.module';
  import { AppConfigModule } from '@app/config';
  import { workFlowDictionaryModule } from './workFlow-Dictionary/workFlow-dictionary.module';
  import { OrchestrationKeyValueCategoryModule } from './orchestration-key-value-category/orchestration-key-value-category.module';
  import { AppLoggerModule } from '@app/shared/logger';
  import { OrchestrationKeyValueStoreModule } from './orchestration-key-value-store/orchestration-key-value-store.module';
  import { PrismaService } from './prisma/prisma.service';
  import { WorkflowOrchestratorModule } from './orchestrator-module/orchestrator.module';
import { TransformerModule } from '@app/shared/data-transformers/transforms.module';

  @Module({
    imports: [
      ApiCallHandlerModule, AppConfigModule,TransformerModule,
      workFlowDictionaryModule,
      OrchestrationKeyValueCategoryModule,
      AppLoggerModule,
      OrchestrationKeyValueStoreModule, 
      WorkflowOrchestratorModule,
    ],
    providers: [PrismaService],
  })
  export class OrchestrationModule { }
