import { forwardRef, Module } from '@nestjs/common';
import { WorkflowStepDependencyController } from './workflow-step-dependency.controller';
import { WorkflowStepDependencyService } from './workflow-step-dependency.service';
import { OrchestrationModule } from '../orchestration.module';

@Module({
  imports: [
              forwardRef(() => OrchestrationModule), 
            ],
  controllers: [WorkflowStepDependencyController],
  providers: [WorkflowStepDependencyService],
})
export class WorkFlowStepDependencyModule {}
