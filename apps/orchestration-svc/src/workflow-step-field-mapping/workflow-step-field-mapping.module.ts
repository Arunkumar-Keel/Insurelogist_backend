import { Module } from "@nestjs/common";
import { WorkflowStepFieldMappingService } from "./workflow-step-field-mapping.service";
import { WorkflowStepFieldMappingController } from "./workflow-step-field-mapping.controller";
import { AuditModule } from "@app/shared/audit-log/audit.module";
import { GrpcValidationModule } from "@app/shared/grpc/validation/grpc-validation.module";

@Module({
  imports: [AuditModule, GrpcValidationModule],
  controllers: [WorkflowStepFieldMappingController],
  providers: [WorkflowStepFieldMappingService],
})
export class WorkflowStepFieldMappingModule {}
