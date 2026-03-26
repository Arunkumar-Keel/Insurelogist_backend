import { Module } from "@nestjs/common";

import { InsVehBodytypeController } from "./Ins-veh-body-type.controller";
import { InsurerVehicleBodyTypeService } from "./Ins-veh-body-type.service";
import { AuditModule } from "@app/shared/audit-log/audit.module";
import { GrpcValidationModule } from "@app/shared/grpc/validation/grpc-validation.module";

@Module({
  imports: [GrpcValidationModule, AuditModule],
  controllers: [InsVehBodytypeController],
  providers: [InsurerVehicleBodyTypeService],
})
export class InsVehBodyTypeModule {}
