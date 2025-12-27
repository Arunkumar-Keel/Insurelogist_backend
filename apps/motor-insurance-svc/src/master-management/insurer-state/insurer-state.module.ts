import { Module } from "@nestjs/common";

import { PrismaService } from "../../prisma/prisma.service";
import { InsurerStateService } from "./insurer-state.service";
import { InsurerStateController } from "./insurer-state.controller";
import { AuditModule } from "@app/shared/audit-log/audit.module";
import { GrpcValidationModule } from "@app/shared/grpc/validation/grpc-validation.module";

@Module({
  imports: [GrpcValidationModule, AuditModule],
  controllers: [InsurerStateController],
  providers: [InsurerStateService, PrismaService],
})
export class InsurerStateModule {}
