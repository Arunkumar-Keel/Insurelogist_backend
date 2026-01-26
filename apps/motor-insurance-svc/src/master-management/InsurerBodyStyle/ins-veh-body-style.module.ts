import { Module } from "@nestjs/common";

import { InsVehBodyStyleController } from "./ins-veh-body-style.controller";
import { InsurerVehicleBodyStyleService } from "./ins-veh-body-style.service";
import { AuditModule } from "@app/shared/audit-log/audit.module";
import { GrpcValidationModule } from "@app/shared/grpc/validation/grpc-validation.module";

@Module({
  imports: [GrpcValidationModule, AuditModule],
  controllers: [InsVehBodyStyleController],
  providers: [InsurerVehicleBodyStyleService],
})
export class InsVehBodyStyleModule {}
