import { Module } from "@nestjs/common";
import { FormOverlayController } from "./form-overlay-controller";
import { FormOverlayService } from "./form-overlay-service";
import { AuditModule } from "@app/shared/audit-log/audit.module";
import { GrpcValidationModule } from "@app/shared/grpc/validation/grpc-validation.module";

@Module({
  imports: [GrpcValidationModule, AuditModule],
  controllers: [FormOverlayController],
  providers: [FormOverlayService],
})
export class FormOverLayModule {}
