import { Module } from "@nestjs/common";
import { WorkflowBindingService } from "./workflow-binding.service";
import { WorkflowBindingController } from "./workflow-binding.controller";
import { AuditModule } from "@app/shared/audit-log/audit.module";
import { GrpcValidationModule } from "@app/shared/grpc/validation/grpc-validation.module";
import { DynamicBindingValidatorService } from "./validators/dynamic-binding-validator.service";

@Module({
  imports: [AuditModule, GrpcValidationModule],
  controllers: [WorkflowBindingController],
  providers: [WorkflowBindingService,DynamicBindingValidatorService],
})
export class WorkflowBindingModule {}
