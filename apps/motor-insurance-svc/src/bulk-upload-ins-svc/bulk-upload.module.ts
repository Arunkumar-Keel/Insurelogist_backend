import { Module } from '@nestjs/common';
import {  BulkUploadInsurerControllerGrpc } from './bulk-upload.controller';
import { BulkUploadInsurerService } from './bulk-upload.service';
import { PrismaService } from '../prisma/prisma.service';

@Module({
  controllers: [BulkUploadInsurerControllerGrpc],
  providers: [BulkUploadInsurerService, PrismaService],
})
export class BulkUploadInsurerModule {}
