import { Module } from "@nestjs/common";
import { InsurerDistrictService } from "./insurer-district.service";
import { InsurerDistrictController } from "./insurer-district.controller";
import { PrismaService } from "../../prisma/prisma.service";
import { AuditModule } from "@app/shared/audit-log/audit.module";
import { GrpcValidationModule } from "@app/shared/grpc/validation/grpc-validation.module";

@Module({
  imports: [GrpcValidationModule, AuditModule],
  controllers: [InsurerDistrictController],
  providers: [InsurerDistrictService, PrismaService],
})
export class InsurerDistrictModule {}
