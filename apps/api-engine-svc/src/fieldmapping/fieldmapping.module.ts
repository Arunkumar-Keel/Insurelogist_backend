import { Module } from "@nestjs/common";
import { FieldmappingService } from "./fieldmapping.service";
import { FieldmappingController } from "./fieldmapping.controller";
import { AuditModule } from "@app/shared/audit-log/audit.module";
import { GrpcValidationModule } from "@app/shared/grpc/validation/grpc-validation.module";

@Module({
  imports: [GrpcValidationModule, AuditModule],
  controllers: [FieldmappingController],
  providers: [FieldmappingService],
})
export class FieldmappingModule {}
