import { Module } from "@nestjs/common";
import { InsurerCountryService } from "./insurer-country.service";
import { InsurerCountryController } from "./insurer-country.controller";
import { PrismaService } from "../../prisma/prisma.service";
import { AuditModule } from "@app/shared/audit-log/audit.module";
import { GrpcValidationModule } from "@app/shared/grpc/validation/grpc-validation.module";

@Module({
  imports: [GrpcValidationModule, AuditModule],
  controllers: [InsurerCountryController],
  providers: [InsurerCountryService, PrismaService],
})
export class InsurerCountryModule {}
