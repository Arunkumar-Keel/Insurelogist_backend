import { forwardRef, Module } from "@nestjs/common";
import { ApiCallHandler } from "./api-call-handler.service";
import { FieldMappingService } from "./field-mapping.service";
import { HttpClientService } from "./http-client.service";
import { GrpcValidationModule } from "@app/shared/grpc/validation/grpc-validation.module";
import { TransformModule } from "../transform-module/transform.module";
import { DynamicGrpcValidationService } from "@app/shared/grpc/validation/dynamic-grpc-validation.service";
import { PrismaService } from "../../prisma/prisma.service";
import { AuditModule } from "@app/shared/audit-log/audit.module";

@Module({
  imports: [GrpcValidationModule, forwardRef(() => TransformModule) , AuditModule],
  providers: [
    ApiCallHandler,
    FieldMappingService,
    HttpClientService,
    DynamicGrpcValidationService,
    PrismaService,
  ],
  exports: [ApiCallHandler, FieldMappingService, HttpClientService],
})
export class ApiCallHandlerModule {}
