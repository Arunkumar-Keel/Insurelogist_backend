import { Module } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { WorkflowStepDependencyService } from "./workflow-step-dependency.service";
import { WorkflowStepDependencyGrpcController } from "./workflow-step-dependency-grpc.controller";
import { GrpcValidationModule } from "@app/shared/grpc/validation/grpc-validation.module";
import { AuditModule } from "@app/shared/audit-log/audit.module";

@Module({
  imports: [GrpcValidationModule,AuditModule],
  controllers: [WorkflowStepDependencyGrpcController],
  providers: [WorkflowStepDependencyService, PrismaService],
})
export class workFlowStepDepedencyModule {}
