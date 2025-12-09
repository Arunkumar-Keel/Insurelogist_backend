import { Module } from '@nestjs/common';
import { OrchestrationSvcController } from './orchestration-svc.controller';
import { OrchestrationSvcService } from './orchestration-svc.service';
import { ApiCallHandlerModule } from './handlers/api-call-handler/modules/api-call-handler.module';
import { AppConfigModule } from '@app/config';
import { TransformModule } from './handlers/transform.module';
import { workFlowDictionaryModule } from './workFlow-Dictionary/workFlow-dictionary.module';
import { OrchestrationKeyValueCategoryModule } from './orchestration-key-value-category/orchestration-key-value-category.module';
import { PrismaService } from './prisma/prisma.service';
import { AppLoggerModule } from '@app/shared/logger';

@Module({
  imports: [ApiCallHandlerModule, AppConfigModule,TransformModule,workFlowDictionaryModule,OrchestrationKeyValueCategoryModule,AppLoggerModule,
  ],
  controllers: [OrchestrationSvcController],
  providers: [OrchestrationSvcService],
})
export class OrchestrationModule { }
