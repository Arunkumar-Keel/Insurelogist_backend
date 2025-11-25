import { Module } from '@nestjs/common';
import { PrismaService } from '../prisma-service/prisma.service';
import { GrpcModule } from '../../../../libs/grpc/grpc-module';
import { WorkflowStepDependencyService } from './workflow-step-dependency.service';
import { WorkflowStepDependencyGrpcController } from './workflow-step-dependency-grpc.controller';

@Module({
    imports:[GrpcModule],
  controllers: [WorkflowStepDependencyGrpcController],
  providers: [WorkflowStepDependencyService,PrismaService],
})
export class workFlowStepDepedencyModule {}
