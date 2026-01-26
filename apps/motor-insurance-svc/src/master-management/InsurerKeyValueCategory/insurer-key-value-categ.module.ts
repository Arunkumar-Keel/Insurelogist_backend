import { Module } from "@nestjs/common";
import { InsurerKeyValueCategoryService } from "./insurer-key-value-categ.service";
import { InsurerKeyValueCategoryController } from "./insurer-key-value-categ.controller";
import { AuditModule } from "@app/shared/audit-log/audit.module";
import { GrpcValidationModule } from "@app/shared/grpc/validation/grpc-validation.module";

@Module({
  imports: [GrpcValidationModule, AuditModule],
  controllers: [InsurerKeyValueCategoryController],
  providers: [InsurerKeyValueCategoryService],
})
export class MotorInsurerKeyValueCatModule {}
