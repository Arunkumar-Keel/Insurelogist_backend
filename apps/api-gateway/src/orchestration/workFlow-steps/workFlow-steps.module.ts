import { Module } from '@nestjs/common';
import { WorkflowStepController } from './workFlow-steps.controller';
import { WorkflowStepService } from './workFlow-steps.service';
import { GrpcModule } from '@app/shared';
import { HttpModule } from '@nestjs/axios';

@Module({
  imports: [GrpcModule,HttpModule],
  controllers: [WorkflowStepController],
  providers: [WorkflowStepService],
})
export class WorkFlowStepsModule {}
