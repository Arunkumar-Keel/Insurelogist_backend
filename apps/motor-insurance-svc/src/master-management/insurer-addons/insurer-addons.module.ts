import { Module } from "@nestjs/common";
import { InsurerAddonsService } from "./insurer-addons.service";
import { InsurerAddonsController } from "./insurer-addons.controller";
import { PrismaService } from "../../prisma/prisma.service";
import { AuditModule } from "@app/shared/audit-log/audit.module";
import { GrpcValidationModule } from "@app/shared/grpc/validation/grpc-validation.module";

@Module({
  imports: [GrpcValidationModule, AuditModule],
  controllers: [InsurerAddonsController],
  providers: [InsurerAddonsService, PrismaService],
})
export class InsurerAddonsModule {}
