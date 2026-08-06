import { Module } from '@nestjs/common';
import { WorkflowJourneyGatewayController } from './workflow-journey.controller';
import { WorkflowJourneyGatewayService } from './workflow-journey.service';
import { GrpcValidationModule } from '@app/shared/grpc/validation/grpc-validation.module';
import { HttpModule } from '@nestjs/axios';

@Module({
  imports: [GrpcValidationModule, HttpModule],
  controllers: [WorkflowJourneyGatewayController],
  providers: [WorkflowJourneyGatewayService],
  exports: [WorkflowJourneyGatewayService],
})
export class WorkflowJourneyGatewayModule {}
