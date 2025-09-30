import { Module } from '@nestjs/common';
import { BulkUploadControllerGrpc } from './bulk-upload.controller';
import { BulkUploadService } from './bulk-upload.service';
import { PrismaService } from '../src/prisma/prisma.service';

@Module({
  controllers: [BulkUploadControllerGrpc],
  providers: [BulkUploadService, PrismaService],
})
export class BulkUploadModule {}
