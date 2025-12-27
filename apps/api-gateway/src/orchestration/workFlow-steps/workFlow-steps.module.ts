import { Module } from '@nestjs/common';
import { WorkflowStepController } from './workFlow-steps.controller';
import { WorkflowStepService } from './workFlow-steps.service';
import { GrpcModule } from '@app/shared';

@Module({
  imports: [GrpcModule],
  controllers: [WorkflowStepController],
  providers: [WorkflowStepService],
})
export class WorkFlowStepsModule {}
