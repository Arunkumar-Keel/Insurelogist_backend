import { Module } from '@nestjs/common';
import { OrchestrationSvcController } from './orchestration-svc.controller';
import { OrchestrationSvcService } from './orchestration-svc.service';
import { ApiCallHandlerModule } from './handlers/api-call-handler/modules/api-call-handler.module';
import { AppConfigModule } from '@app/config';
import { TransformModule } from './handlers/transform.module';

@Module({
  imports: [ApiCallHandlerModule, AppConfigModule,TransformModule],
  controllers: [OrchestrationSvcController],
  providers: [OrchestrationSvcService],
})
export class OrchestrationModule { }
