import { forwardRef, Module } from '@nestjs/common';
import { WorkflowBindingService } from './workflow-binding.service';
import { WorkflowBindingController } from './workflow-binding.controller';
import { OrchestrationModule } from '../orchestration.module';

@Module({
  imports: [
    forwardRef(() => OrchestrationModule),
  ],
  controllers: [WorkflowBindingController],
  providers: [WorkflowBindingService],
})
export class WorkflowBindingModule { }
