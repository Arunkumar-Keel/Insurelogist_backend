import { Module } from "@nestjs/common";
import { ApiCallHandlerModule } from "../handlers/api-call-handler/api-call-handler.module";
import { WorkflowOrchestratorGrpcController } from "./orchestrator.controller";
import { WorkflowOrchestratorService } from "./orchestrator.service";
import { StepExecutorService } from "./step-executor.service";
import { GrpcModule } from "@app/shared/grpc/grpc-module";
import { PrismaService } from "../prisma/prisma.service";
import { WorkflowExecutorService } from "./WorkflowExecutor.service";


@Module({
  imports: [
    GrpcModule,             
    ApiCallHandlerModule,    
  ],
  controllers: [
    WorkflowOrchestratorGrpcController
  ],
  providers: [
    WorkflowOrchestratorService,
    StepExecutorService,
    WorkflowExecutorService,
    PrismaService
  ],
  exports: [
    WorkflowOrchestratorService
  ]
})
export class WorkflowOrchestratorModule {}