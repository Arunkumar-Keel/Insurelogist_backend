import { Module } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { InsurerVariantController } from "./insurer-vehicle-variant.controller";
import { InsurerVariantService } from "./insurer-vechicle-variant-service";
import { GrpcValidationModule } from "@app/shared/grpc/validation/grpc-validation.module";

@Module({
  imports: [GrpcValidationModule],
  controllers: [InsurerVariantController],
  providers: [InsurerVariantService, PrismaService],
})
export class InsurerVehicleVariantModule {}
