import {  Module } from '@nestjs/common';
import { ApiCallHandler } from '../services/api-call-handler.service';
import { FieldMappingService } from '../services/field-mapping.service';
import { DataTransformationSvc } from '../services/data-transformer.service';
import { HttpClientService } from '../services/http-client.service';
import { GrpcModule } from '@app/shared/grpc/grpc-module';
import { TransformModule } from '../../transform.module';
import { DynamicGrpcValidationService } from '@app/shared/grpc/dynamic-grpc-validation.service';
import { TransformService } from '../../transform.handler';

@Module({
  imports: [
    GrpcModule,
    // TransformModule,
  ],
  providers: [
    TransformService,
    ApiCallHandler,
    FieldMappingService,
    DataTransformationSvc, 
    HttpClientService,
    DynamicGrpcValidationService,
     
  ],
  exports: [ApiCallHandler, FieldMappingService, DataTransformationSvc, HttpClientService]})
export class ApiCallHandlerModule {}