import { Module } from "@nestjs/common";
import { InsurerCityService } from "./insurer-city.service";
import { InsurerCityController } from "./insurer-city.controller";
import { AuditModule } from "@app/shared/audit-log/audit.module";
import { PrismaService } from "../../prisma/prisma.service";
import { GrpcValidationModule } from "@app/shared/grpc/validation/grpc-validation.module";

@Module({
  imports: [GrpcValidationModule, AuditModule],
  controllers: [InsurerCityController],
  providers: [InsurerCityService, PrismaService],
})
export class InsurerCityModule {}
