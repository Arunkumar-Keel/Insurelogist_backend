import { Module } from '@nestjs/common';
import {  BulkUploadInsurerControllerGrpc } from './bulk-upload.controller';
import { BulkUploadInsurerService } from './bulk-upload.service';
import { PrismaService } from '../prisma/prisma.service';
import { GrpcModule } from '@app/shared/grpc/grpc-module';
import { DynamicGrpcValidationService } from '@app/shared/grpc/dynamic-grpc-validation.service';


@Module({
  imports: [GrpcModule],
  controllers: [BulkUploadInsurerControllerGrpc, GrpcModule],
  providers: [BulkUploadInsurerService, PrismaService, DynamicGrpcValidationService],
})
export class BulkUploadInsurerModule {}
