import { Module } from "@nestjs/common";
import { InsurerCoverageService } from "./insurer-coverage.service";
import { InsurerCoverageController } from "./insurer-coverage.controller";
import { AuditModule } from "@app/shared/audit-log/audit.module";
import { GrpcValidationModule } from "@app/shared/grpc/validation/grpc-validation.module";

@Module({
  imports: [GrpcValidationModule, AuditModule],
  controllers: [InsurerCoverageController],
  providers: [InsurerCoverageService],
})
export class InsurerCoverageModule {}
