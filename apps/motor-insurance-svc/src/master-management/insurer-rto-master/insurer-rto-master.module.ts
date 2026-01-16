import { Module } from "@nestjs/common";
import { InsurerRtoMasterService } from "./insurer-rto-master.service";
import { InsurerRtoMasterController } from "./insurer-rto-master.controller";
import { PrismaService } from "../../prisma/prisma.service";
import { GrpcValidationModule } from "@app/shared/grpc/validation/grpc-validation.module";
import { AuditModule } from "@app/shared/audit-log/audit.module";

@Module({
  imports: [GrpcValidationModule,AuditModule],
  controllers: [InsurerRtoMasterController],
  providers: [InsurerRtoMasterService, PrismaService],
})
export class InsurerRtoMasterModule {}
