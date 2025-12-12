import {  forwardRef, Module } from '@nestjs/common';
import { ApiCallHandler } from './api-call-handler.service';
import { FieldMappingService } from './field-mapping.service';
import { DataTransformationSvc } from './data-transformer.service';
import { HttpClientService } from './http-client.service';
import { GrpcModule } from '@app/shared/grpc/grpc-module';
import { TransformModule } from '../TransformModule/transform.module';
import { DynamicGrpcValidationService } from '@app/shared/grpc/dynamic-grpc-validation.service';

@Module({
  imports: [
    GrpcModule,
    TransformModule,
  ],
  providers: [
    ApiCallHandler,
    FieldMappingService,
    DataTransformationSvc, 
    HttpClientService,
    DynamicGrpcValidationService,
  ],
  exports: [ApiCallHandler, FieldMappingService, DataTransformationSvc, HttpClientService]})
export class ApiCallHandlerModule {}