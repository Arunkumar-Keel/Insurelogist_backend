import { Module } from "@nestjs/common";
import { AuditModule } from "@app/shared/audit-log/audit.module";
import { FormUiSchemaController } from "./form-ui-schema.controller";
import { FormUiSchemaService } from "./form-ui-schema.service";
import { GrpcValidationModule } from "@app/shared/grpc/validation/grpc-validation.module";

@Module({
  imports: [GrpcValidationModule, AuditModule],
  controllers: [FormUiSchemaController],
  providers: [FormUiSchemaService],
})
export class FormuiSchemaModule {}
