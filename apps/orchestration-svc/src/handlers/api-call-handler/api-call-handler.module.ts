import { forwardRef, Module } from "@nestjs/common";
import { ApiCallHandler } from "./api-call-handler.service";
import { FieldMappingService } from "./field-mapping.service";
import { HttpClientService } from "./http-client.service";
import { GrpcValidationModule } from "@app/shared/grpc/validation/grpc-validation.module";
import { TransformModule } from "../transform-module/transform.module";
import { DynamicGrpcValidationService } from "@app/shared/grpc/validation/dynamic-grpc-validation.service";
import { AuditModule } from "@app/shared/audit-log/audit.module";
import { PrismaModule } from "../../prisma/prisma.module";
import { HybridEncryptionModule } from "../../auth/hybrid-encryption/hybrid-encryption.module";
import { RedisModule } from "@app/shared/redis/redis.module";

@Module({
  imports: [
    GrpcValidationModule,
    forwardRef(() => TransformModule),
    AuditModule,
    PrismaModule,
    HybridEncryptionModule,
    RedisModule,
  ],
  providers: [
    ApiCallHandler,
    FieldMappingService,
    HttpClientService,
    DynamicGrpcValidationService,
  ],
  exports: [ApiCallHandler, FieldMappingService, HttpClientService],
})
export class ApiCallHandlerModule {}
