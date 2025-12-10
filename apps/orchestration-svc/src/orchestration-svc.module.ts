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

@Module({
  imports: [ApiCallHandlerModule, AppConfigModule,TransformModule,workFlowDictionaryModule,OrchestrationKeyValueCategoryModule,AppLoggerModule,OrchestrationKeyValueStoreModule
  ],
  controllers: [OrchestrationSvcController],
  providers: [OrchestrationSvcService],
})
export class OrchestrationModule { }
