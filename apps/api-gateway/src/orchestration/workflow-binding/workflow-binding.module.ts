import { Module } from '@nestjs/common';
import { WorkflowBindingService } from './workflow-binding.service';
import { WorkflowBindingController } from './workflow-binding.controller';
import { GrpcModule } from '@app/shared';

@Module({
  imports: [GrpcModule],
  controllers: [WorkflowBindingController],
  providers: [WorkflowBindingService],
})
export class WorkflowBindingModule {}
