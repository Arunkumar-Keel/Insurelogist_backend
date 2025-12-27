import { Module } from '@nestjs/common';
import { OrchestratorController } from './workFlowOrchestrator.controller';
import { OrchestratorService } from './workFlowOrchestrator.service';
import { GrpcModule } from '@app/shared';

@Module({
  imports: [GrpcModule],
  controllers: [OrchestratorController],
  providers: [OrchestratorService],
})
export class WorkFlowOrchestratorModule {}
