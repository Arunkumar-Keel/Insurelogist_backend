import { Module } from '@nestjs/common';
import { PrismaService } from '../prisma-service/prisma.service';
import { GrpcModule } from '../../../../libs/grpc/grpc-module';
import { WorkflowStepGrpcController } from './work-flow-step.controller';
import { WorkflowStepService } from './work-flow-step.service';

@Module({
    imports:[GrpcModule],
  controllers: [WorkflowStepGrpcController],
  providers: [WorkflowStepService,PrismaService],
})
export class workFlowStepModule {}
