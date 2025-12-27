import { Module } from "@nestjs/common";
import { PrismaService } from "../prisma-service/prisma.service";
import { FormBlueprintController } from "./form-blue-print-controller";
import { FormBlueprintService } from "./form-blue-print-service";
import { AuditModule } from "@app/shared/audit-log/audit.module";
import { GrpcValidationModule } from "@app/shared/grpc/validation/grpc-validation.module";

@Module({
  imports: [GrpcValidationModule, AuditModule],
  controllers: [FormBlueprintController],
  providers: [FormBlueprintService, PrismaService],
})
export class FormBluePrintModule {}
