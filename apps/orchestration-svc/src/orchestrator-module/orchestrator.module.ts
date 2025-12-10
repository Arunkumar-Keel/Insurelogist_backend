import { Module } from "@nestjs/common";
import { GrpcModule } from "../../../../libs/grpc/grpc-module";
import { ApiCallHandlerModule } from "../handlers/api-call-handler/modules/api-call-handler.module";
import { WorkflowOrchestratorGrpcController } from "./orchestrator.controller";
import { WorkflowOrchestratorService } from "./orchestrator.service";
import { StepExecutorService } from "./step-executor.service";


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
    WorkflowOrchestratorService,
    StepExecutorService,
    ApiCallHandlerModule,
  ],
  exports: [
    WorkflowOrchestratorService
  ]
})
export class WorkflowOrchestratorModule {}