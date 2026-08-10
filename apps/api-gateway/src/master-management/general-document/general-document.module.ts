import { Module } from '@nestjs/common';
import { GeneralDocumentController } from './general-document.controller';
import { GeneralDocumentGatewayService } from './general-document.service';
import { FileUploadModule } from '@app/shared/uploads/file-upload/file-upload.module';
import { GrpcModule } from '@app/shared';
import { HttpModule } from '@nestjs/axios';

@Module({
  imports: [GrpcModule, FileUploadModule, HttpModule],
  controllers: [GeneralDocumentController],
  providers: [GeneralDocumentGatewayService],
  exports: [GeneralDocumentGatewayService],
})
export class GeneralDocumentGatewayModule {}
