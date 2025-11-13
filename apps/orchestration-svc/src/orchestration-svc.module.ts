import { Module } from '@nestjs/common';
import { OrchestrationSvcController } from './orchestration-svc.controller';
import { OrchestrationSvcService } from './orchestration-svc.service';

@Module({
  imports: [],
  controllers: [OrchestrationSvcController],
  providers: [OrchestrationSvcService],
})
export class OrchestrationSvcModule {}
