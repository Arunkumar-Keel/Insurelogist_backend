import { forwardRef, Module } from "@nestjs/common";
import { JwtModule } from "@nestjs/jwt";
import { TransformService } from "./transform.service";

import { DataTransformerService } from "../../../../../libs/shared/src/data-transformers/data-tranformer.service";

import { GrpcValidationModule } from "@app/shared/grpc/validation/grpc-validation.module";
import { DynamicGrpcValidationService } from "@app/shared/grpc/validation/dynamic-grpc-validation.service";
import { TransformerModule } from "@app/shared/data-transformers/transforms.module";
import { BasicTransformService } from "@app/shared/data-transformers/basic.transform.service";
import { DateTransformService } from "@app/shared/data-transformers/date-transform.service";
import { ObjectTransformService } from "@app/shared/data-transformers/object-transform.service";
import { ArrayTransformService } from "@app/shared/data-transformers/array-transform.service";
import { ApiTransformService } from "@app/shared/data-transformers/api-transform.service";
import { ValidationTransformService } from "@app/shared/data-transformers/validation-transform.service";
import { SanitizationService } from "@app/shared/data-transformers/sanitization.service";
import { CryptoTransformService } from "@app/shared/data-transformers/crypto-transform.service";
import { InsuranceTransformService } from "@app/shared/data-transformers/insurance-transform.service";
import { TransformController } from "./transform.controller";
import { ValidationHandler } from "../validation-handler/validation.handler";
import { DataDirectionService } from "./common/data-direction.service";
import { MotorEnrichmentService } from "./motor/motor-enrichment.service";
import { FileUploadModule } from "@app/shared/uploads/file-upload/file-upload.module";

@Module({
  imports: [
    GrpcValidationModule,
    JwtModule.register({}),
    forwardRef(() => TransformerModule),
    FileUploadModule,
  ],
  controllers: [TransformController],
  providers: [
    TransformService,
    DynamicGrpcValidationService,
    DataTransformerService,
    BasicTransformService,
    DateTransformService,
    ObjectTransformService,
    ArrayTransformService,
    ApiTransformService,
    ValidationTransformService,
    SanitizationService,
    CryptoTransformService,
    InsuranceTransformService,
    ValidationHandler,
    DataDirectionService,
    MotorEnrichmentService

  ],
  exports: [
    TransformService,
    DynamicGrpcValidationService,
    DataTransformerService,
    BasicTransformService,
    DateTransformService,
    ObjectTransformService,
    ArrayTransformService,
    ApiTransformService,
    ValidationTransformService,
    SanitizationService,
    CryptoTransformService,
    InsuranceTransformService,

  ],
})
export class TransformModule { }
