import { Module } from '@nestjs/common';
import { PrismaService } from '../prisma-service/prisma.service';
import { WorkflowStepGrpcController } from './work-flow-step.controller';
import { WorkflowStepService } from './work-flow-step.service';
import { GrpcModule } from '@app/shared/grpc/grpc-module';

@Module({
    imports:[GrpcModule],
  controllers: [WorkflowStepGrpcController],
  providers: [WorkflowStepService,PrismaService],
})
export class workFlowStepModule {}
