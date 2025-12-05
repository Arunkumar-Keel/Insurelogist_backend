import { Module } from '@nestjs/common';
import { OrchestrationSvcController } from './orchestration-svc.controller';
import { OrchestrationSvcService } from './orchestration-svc.service';
import { ApiCallHandlerModule } from './handlers/api-call-handler/modules/api-call-handler.module';

@Module({
  imports: [ApiCallHandlerModule],
  controllers: [OrchestrationSvcController],
  providers: [OrchestrationSvcService],
})
export class OrchestrationSvcModule {}
