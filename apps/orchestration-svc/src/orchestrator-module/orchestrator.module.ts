import { Module } from "@nestjs/common";
import { ApiCallHandlerModule } from "../handlers/api-call-handler/api-call-handler.module";
import { WorkflowOrchestratorGrpcController } from "./orchestrator.controller";
import { WorkflowOrchestratorService } from "./orchestrator.service";
import { StepExecutorService } from "./step-executor.service";
import { GrpcValidationModule } from "@app/shared/grpc/validation/grpc-validation.module";
import { PrismaService } from "../prisma/prisma.service";
import { WorkflowExecutorService } from "./WorkflowExecutor.service";
import { DependencyEvaluationService } from "./dependency-evaluation.service";

@Module({
  imports: [GrpcValidationModule, ApiCallHandlerModule],
  controllers: [WorkflowOrchestratorGrpcController],
  providers: [
    WorkflowOrchestratorService,
    StepExecutorService,
    WorkflowExecutorService,
    DependencyEvaluationService,
    PrismaService,
  ],
  exports: [WorkflowOrchestratorService],
})
export class WorkflowOrchestratorModule {}
