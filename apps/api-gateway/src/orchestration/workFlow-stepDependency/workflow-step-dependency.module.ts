import { Module } from '@nestjs/common';
import { WorkflowStepDependencyController } from './workflow-step-dependency.controller';
import { WorkflowStepDependencyService } from './workflow-step-dependency.service';
import { GrpcModule } from '@app/shared';
import { HttpModule } from '@nestjs/axios';

@Module({
  imports: [GrpcModule,HttpModule],
  controllers: [WorkflowStepDependencyController],
  providers: [WorkflowStepDependencyService],
})
export class WorkFlowStepDependencyModule {}
