import { Module } from "@nestjs/common";
import { InsurerRegistryController } from "./insurer-registry.controller";
import { InsurerRegistryService } from "./insurer-registry.service";
import { PrismaService } from "../prisma-service/prisma.service";
import { AuditModule } from "@app/shared/audit-log/audit.module";
import { GrpcValidationModule } from "@app/shared/grpc/validation/grpc-validation.module";

@Module({
  imports: [GrpcValidationModule, AuditModule],
  controllers: [InsurerRegistryController],
  providers: [InsurerRegistryService, PrismaService],
})
export class InsurerRegistryModule {}
