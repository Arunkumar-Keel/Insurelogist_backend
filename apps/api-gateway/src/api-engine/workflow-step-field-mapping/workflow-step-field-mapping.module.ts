import { forwardRef, Module } from '@nestjs/common';
import { WorkflowStepFieldMappingService } from './workflow-step-field-mapping.service';
import { WorkflowStepFieldMappingController } from './workflow-step-field-mapping.controller';
import { ApiEngineModule } from '../api-engine.module';

@Module({
  imports: [
            forwardRef(() => ApiEngineModule), 
          ],
  controllers: [WorkflowStepFieldMappingController],
  providers: [WorkflowStepFieldMappingService],
})
export class WorkflowStepFieldMappingModule {}
