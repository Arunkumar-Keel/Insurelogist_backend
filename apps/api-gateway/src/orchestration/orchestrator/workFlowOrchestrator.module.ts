import { forwardRef, Module } from '@nestjs/common';
import { OrchestrationModule } from '../orchestration.module';
import { OrchestratorController } from './workFlowOrchestrator.controller';
import { OrchestratorService } from './workFlowOrchestrator.service';

@Module({
 imports: [
       forwardRef(() => OrchestrationModule),
     ],
  controllers: [OrchestratorController],
  providers: [OrchestratorService],
})
export class WorkFlowOrchestratorModule {}
