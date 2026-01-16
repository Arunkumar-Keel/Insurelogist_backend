import { Module } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { InsurerModelService } from "./insurer-veh-model.service";
import { InsurerVehicleModelController } from "./insurer-veh-model.controller";
import { GrpcValidationModule } from "@app/shared/grpc/validation/grpc-validation.module";
import { AuditModule } from "@app/shared/audit-log/audit.module";

@Module({
  imports: [GrpcValidationModule,AuditModule],
  controllers: [InsurerVehicleModelController],
  providers: [InsurerModelService, PrismaService],
})
export class InsurerModelModule {}
