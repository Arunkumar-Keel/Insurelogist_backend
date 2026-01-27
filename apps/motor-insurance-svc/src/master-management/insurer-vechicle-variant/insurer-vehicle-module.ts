import { Module } from "@nestjs/common";
import { InsurerVariantController } from "./insurer-vehicle-variant.controller";
import { InsurerVariantService } from "./insurer-vechicle-variant-service";
import { GrpcValidationModule } from "@app/shared/grpc/validation/grpc-validation.module";
import { AuditModule } from "@app/shared/audit-log/audit.module";

@Module({
  imports: [GrpcValidationModule,AuditModule],
  controllers: [InsurerVariantController],
  providers: [InsurerVariantService],
})
export class InsurerVehicleVariantModule {}
