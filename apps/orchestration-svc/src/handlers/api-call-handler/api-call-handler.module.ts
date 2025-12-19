import {  forwardRef, Module } from '@nestjs/common';
import { ApiCallHandler } from './api-call-handler.service';
import { FieldMappingService } from './field-mapping.service';
import { HttpClientService } from './http-client.service';
import { GrpcModule } from '@app/shared/grpc/grpc-module';
import { TransformModule } from '../transformModule/transform.module';
import { DynamicGrpcValidationService } from '@app/shared/grpc/dynamic-grpc-validation.service';
import { PrismaService } from '../../prisma/prisma.service';

@Module({
  imports: [
    GrpcModule,
   forwardRef(() => TransformModule), 
  ],
  providers: [
    ApiCallHandler,
    FieldMappingService,
    HttpClientService,
    DynamicGrpcValidationService,
    PrismaService
  ],
  exports: [ApiCallHandler, FieldMappingService, HttpClientService]})
export class ApiCallHandlerModule {}