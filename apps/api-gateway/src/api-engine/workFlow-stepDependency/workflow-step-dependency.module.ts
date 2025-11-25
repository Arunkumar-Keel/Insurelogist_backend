import { forwardRef, Module } from '@nestjs/common';
import { ApiEngineModule } from '../api-engine.module';
import { WorkflowStepDependencyController } from './workflow-step-dependency.controller';
import { WorkflowStepDependencyService } from './workflow-step-dependency.service';

@Module({
  imports: [
              forwardRef(() => ApiEngineModule), 
            ],
  controllers: [WorkflowStepDependencyController],
  providers: [WorkflowStepDependencyService],
})
export class WorkFlowStepDependencyModule {}
