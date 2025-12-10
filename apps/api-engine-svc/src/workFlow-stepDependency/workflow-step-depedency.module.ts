import { Module } from '@nestjs/common';
import { PrismaService } from '../prisma-service/prisma.service';
import { WorkflowStepDependencyService } from './workflow-step-dependency.service';
import { WorkflowStepDependencyGrpcController } from './workflow-step-dependency-grpc.controller';
import { GrpcModule } from '@app/shared/grpc/grpc-module';

@Module({
    imports:[GrpcModule],
  controllers: [WorkflowStepDependencyGrpcController],
  providers: [WorkflowStepDependencyService,PrismaService],
})
export class workFlowStepDepedencyModule {}
