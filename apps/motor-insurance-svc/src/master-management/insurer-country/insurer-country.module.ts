import { Module } from "@nestjs/common";
import { InsurerCountryService } from "./insurer-country.service";
import { InsurerCountryController } from "./insurer-country.controller";
import { AuditModule } from "@app/shared/audit-log/audit.module";
import { GrpcValidationModule } from "@app/shared/grpc/validation/grpc-validation.module";

@Module({
  imports: [GrpcValidationModule, AuditModule],
  controllers: [InsurerCountryController],
  providers: [InsurerCountryService],
})
export class InsurerCountryModule {}
