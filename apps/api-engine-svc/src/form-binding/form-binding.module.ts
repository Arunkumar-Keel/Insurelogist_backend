import { Module } from "@nestjs/common";
import { PrismaService } from "../prisma-service/prisma.service";
import { FormBindingController } from "./form-binding.controller";
import { FormBindingService } from "./form-binding.service";
import { AuditModule } from "@app/shared/audit-log/audit.module";
import { GrpcValidationModule } from "@app/shared/grpc/validation/grpc-validation.module";

@Module({
  imports: [GrpcValidationModule, AuditModule],
  controllers: [FormBindingController],
  providers: [FormBindingService, PrismaService],
})
export class FormBindingModule {}
