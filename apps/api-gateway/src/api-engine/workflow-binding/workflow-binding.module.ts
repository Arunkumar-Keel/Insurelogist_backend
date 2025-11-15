import { forwardRef, Module } from '@nestjs/common';
import { WorkflowBindingService } from './workflow-binding.service';
import { WorkflowBindingController } from './workflow-binding.controller';
import { ApiEngineModule } from '../api-engine.module';

@Module({
  imports: [
    forwardRef(() => ApiEngineModule),
  ],
  controllers: [WorkflowBindingController],
  providers: [WorkflowBindingService],
})
export class WorkflowBindingModule { }
