import { forwardRef, Module } from '@nestjs/common';
import { WorkflowStepController } from './workFlow-steps.controller';
import { WorkflowStepService } from './workFlow-steps.service';
import { OrchestrationModule } from '../orchestration.module';

@Module({
  imports: [
              forwardRef(() => OrchestrationModule), 
            ],
  controllers: [WorkflowStepController],
  providers: [WorkflowStepService],
})
export class WorkFlowStepsModule {}
