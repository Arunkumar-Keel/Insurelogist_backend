import { Module } from "@nestjs/common";
import { InsurerPincodeService } from "./insurer-pincode.service";
import { InsurerPincodeController } from "./insurer-pincode.controller";
import { PrismaService } from "../../prisma/prisma.service";
import { AuditModule } from "@app/shared/audit-log/audit.module";
import { GrpcValidationModule } from "@app/shared/grpc/validation/grpc-validation.module";

@Module({
  imports: [GrpcValidationModule, AuditModule],
  controllers: [InsurerPincodeController],
  providers: [InsurerPincodeService, PrismaService],
})
export class InsurerPincodeModule {}
