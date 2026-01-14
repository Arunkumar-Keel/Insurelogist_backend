import { Module } from "@nestjs/common";
import { SchemaService } from "./schema.service";
import { SchemaController } from "./schema.controller";
import { PrismaService } from "../prisma-service/prisma.service";
import { GrpcValidationModule } from "@app/shared/grpc/validation/grpc-validation.module";
import { AuditModule } from "@app/shared/audit-log/audit.module";

@Module({
  imports: [GrpcValidationModule,AuditModule],
  controllers: [SchemaController],
  providers: [SchemaService, PrismaService],
})
export class SchemaModule {}
