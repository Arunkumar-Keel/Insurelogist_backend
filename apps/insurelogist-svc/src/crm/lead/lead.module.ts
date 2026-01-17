import { Module } from "@nestjs/common";
import { LeadService } from "./lead.service";
import { LeadController } from "./lead.controller";
import { PrismaService } from "../../prisma-service/prisma.service";
import { GrpcValidationModule } from "@app/shared/grpc/validation/grpc-validation.module";
import { ConfigModule } from "@nestjs/config";
import { HttpModule } from "@nestjs/axios";
import { AuditModule } from "@app/shared/audit-log/audit.module";

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    HttpModule,
    GrpcValidationModule,
    AuditModule
  ],
  controllers: [LeadController],
  providers: [LeadService, PrismaService],
})
export class LeadModule {}
