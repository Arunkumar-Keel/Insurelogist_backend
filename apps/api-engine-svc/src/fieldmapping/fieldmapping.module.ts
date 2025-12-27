import { Module } from "@nestjs/common";
import { FieldmappingService } from "./fieldmapping.service";
import { FieldmappingController } from "./fieldmapping.controller";
import { PrismaService } from "../prisma-service/prisma.service";
import { AuditModule } from "@app/shared/audit-log/audit.module";
import { GrpcValidationModule } from "@app/shared/grpc/validation/grpc-validation.module";

@Module({
  imports: [GrpcValidationModule, AuditModule],
  controllers: [FieldmappingController],
  providers: [FieldmappingService, PrismaService],
})
export class FieldmappingModule {}
