import { Module } from "@nestjs/common";
import { ApiRegistryService } from "./api-registry.service";
import { ApiRegistryController } from "./api-registry.controller";
import { AuditModule } from "@app/shared/audit-log/audit.module";
import { PrismaService } from "../prisma-service/prisma.service";
import { GrpcValidationModule } from "@app/shared/grpc/validation/grpc-validation.module";

@Module({
  imports: [AuditModule, GrpcValidationModule],
  controllers: [ApiRegistryController],
  providers: [ApiRegistryService, PrismaService],
})
export class ApiRegistryModule {}
