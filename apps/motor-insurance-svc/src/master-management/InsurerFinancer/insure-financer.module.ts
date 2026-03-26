import { Module } from "@nestjs/common";

import { InsurerFinancerController } from "./insurer-financer.controller";
import { InsurerFinancerService } from "./insurer-financer.service";
import { AuditModule } from "@app/shared/audit-log/audit.module";
import { GrpcValidationModule } from "@app/shared/grpc/validation/grpc-validation.module";

@Module({
  imports: [GrpcValidationModule, AuditModule],
  controllers: [InsurerFinancerController],
  providers: [InsurerFinancerService],
})
export class InsurerFinancerModule {}
