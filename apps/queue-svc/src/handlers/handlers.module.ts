import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { WorkflowStepHandler } from './workflow-step.handler';
import { GrpcValidationModule } from '@app/shared';

@Module({
  imports: [
    ConfigModule,
   GrpcValidationModule
   
  ],
    controllers: [
    WorkflowStepHandler, 
  ],
  providers: [
    WorkflowStepHandler
  ],
  exports: [
    WorkflowStepHandler
  ],
})
export class HandlersModule {}