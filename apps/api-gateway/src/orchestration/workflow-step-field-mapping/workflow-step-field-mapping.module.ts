import { forwardRef, Module } from '@nestjs/common';
import { WorkflowStepFieldMappingService } from './workflow-step-field-mapping.service';
import { WorkflowStepFieldMappingController } from './workflow-step-field-mapping.controller';
import { OrchestrationModule } from '../orchestration.module';

@Module({
  imports: [
            forwardRef(() => OrchestrationModule), 
          ],
  controllers: [WorkflowStepFieldMappingController],
  providers: [WorkflowStepFieldMappingService],
})
export class WorkflowStepFieldMappingModule {}
