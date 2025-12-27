import { Module } from "@nestjs/common";
import { PrismaService } from "../prisma-service/prisma.service";
import { FormOverlayController } from "./form-overlay-controller";
import { FormOverlayService } from "./form-overlay-service";
import { AuditModule } from "@app/shared/audit-log/audit.module";
import { GrpcValidationModule } from "@app/shared/grpc/validation/grpc-validation.module";

@Module({
  imports: [GrpcValidationModule, AuditModule],
  controllers: [FormOverlayController],
  providers: [FormOverlayService, PrismaService],
})
export class FormOverLayModule {}
