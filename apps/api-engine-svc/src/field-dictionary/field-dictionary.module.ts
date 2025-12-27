import { Module } from "@nestjs/common";
import { FieldDictionaryService } from "./field-dictionary.service";
import { FieldDictionaryController } from "./field-dictionary.controller";
import { PrismaService } from "../prisma-service/prisma.service";
import { AuditModule } from "@app/shared/audit-log/audit.module";
import { GrpcValidationModule } from "@app/shared/grpc/validation/grpc-validation.module";

@Module({
  imports: [GrpcValidationModule, AuditModule],
  controllers: [FieldDictionaryController],
  providers: [FieldDictionaryService, PrismaService],
})
export class FieldDictionaryModule {}
