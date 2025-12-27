import { Module } from '@nestjs/common';
import { WorkflowStepFieldMappingService } from './workflow-step-field-mapping.service';
import { WorkflowStepFieldMappingController } from './workflow-step-field-mapping.controller';
import { GrpcModule } from '@app/shared';

@Module({
  imports: [GrpcModule],
  controllers: [WorkflowStepFieldMappingController],
  providers: [WorkflowStepFieldMappingService],
})
export class WorkflowStepFieldMappingModule {}
