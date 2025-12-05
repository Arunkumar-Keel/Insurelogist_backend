import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { TransformService } from './transform.handler';
import { TransformController } from './transform.controller';
import { GrpcModule } from '../../../../libs/grpc/grpc-module';
import { DynamicGrpcValidationService } from '../../../../libs/grpc/dynamic-grpc-validation.service';
import { DataTransformerService } from '../../../../libs/shared/src/data-transformers/data-tranformer.service';
import { 
  ApiTransformService,
  ArrayTransformService,
  BasicTransformService,
  CryptoTransformService,
  DateTransformService,
  InsuranceTransformService,
  ObjectTransformService,
  SanitizationService,
  ValidationTransformService
} from '../../../../libs/shared/src/data-transformers';

@Module({
  imports: [
    GrpcModule,
    JwtModule.register({}), 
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
  ],
  exports: [TransformService],
})
export class TransformModule {}
