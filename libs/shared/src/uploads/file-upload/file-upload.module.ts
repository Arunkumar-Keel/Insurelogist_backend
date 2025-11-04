// file-upload.module.ts
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { FileUploadService } from './file-upload.service';
import { FileValidationService } from '@app/shared/validation/file-validation.service';

@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true })],
  providers: [FileUploadService, FileValidationService],
  exports: [FileUploadService, FileValidationService],
})
export class FileUploadModule {}