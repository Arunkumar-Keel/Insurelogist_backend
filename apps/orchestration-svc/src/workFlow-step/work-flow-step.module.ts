import { Module } from "@nestjs/common";
import { WorkflowStepGrpcController } from "./work-flow-step.controller";
import { WorkflowStepService } from "./work-flow-step.service";
import { GrpcValidationModule } from "@app/shared/grpc/validation/grpc-validation.module";
import { AuditModule } from "@app/shared/audit-log/audit.module";

@Module({
  imports: [GrpcValidationModule,AuditModule],
  controllers: [WorkflowStepGrpcController],
  providers: [WorkflowStepService],
})
export class workFlowStepModule {}
