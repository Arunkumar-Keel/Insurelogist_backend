import { Module } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { WorkflowStepGrpcController } from "./work-flow-step.controller";
import { WorkflowStepService } from "./work-flow-step.service";
import { GrpcValidationModule } from "@app/shared/grpc/validation/grpc-validation.module";

@Module({
  imports: [GrpcValidationModule],
  controllers: [WorkflowStepGrpcController],
  providers: [WorkflowStepService, PrismaService],
})
export class workFlowStepModule {}
