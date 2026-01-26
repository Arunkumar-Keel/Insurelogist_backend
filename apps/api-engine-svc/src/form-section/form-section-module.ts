import { Module } from "@nestjs/common";
import { FormSectionController } from "./form-section-controller";
import { FormSectionService } from "./form-section-service";
import { AuditModule } from "@app/shared/audit-log/audit.module";
import { GrpcValidationModule } from "@app/shared/grpc/validation/grpc-validation.module";

@Module({
  imports: [GrpcValidationModule, AuditModule],
  controllers: [FormSectionController],
  providers: [FormSectionService],
})
export class FormSectionModule {}
