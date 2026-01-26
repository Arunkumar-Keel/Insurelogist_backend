import { Module } from "@nestjs/common";
import { AuditModule } from "@app/shared/audit-log/audit.module";
import { FormTemplateController } from "./form-template.controller";
import { FormTemplateService } from "./form-template.service";
import { GrpcValidationModule } from "@app/shared/grpc/validation/grpc-validation.module";

@Module({
  imports: [GrpcValidationModule, AuditModule],
  controllers: [FormTemplateController],
  providers: [FormTemplateService],
})
export class FormTemplateModule {}
