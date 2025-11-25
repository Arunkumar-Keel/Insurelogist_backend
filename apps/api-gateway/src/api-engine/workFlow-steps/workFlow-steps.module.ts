import { forwardRef, Module } from '@nestjs/common';
import { ApiEngineModule } from '../api-engine.module';
import { WorkflowStepController } from './workFlow-steps.controller';
import { WorkflowStepService } from './workFlow-steps.service';

@Module({
  imports: [
              forwardRef(() => ApiEngineModule), 
            ],
  controllers: [WorkflowStepController],
  providers: [WorkflowStepService],
})
export class WorkFlowStepsModule {}
