import { Module } from '@nestjs/common';
import { WorkflowBindingService } from './workflow-binding.service';
import { WorkflowBindingController } from './workflow-binding.controller';
import { GrpcModule } from '@app/shared';
import { HttpModule } from '@nestjs/axios';

@Module({
  imports: [GrpcModule,HttpModule],
  controllers: [WorkflowBindingController],
  providers: [WorkflowBindingService],
})
export class WorkflowBindingModule {}
