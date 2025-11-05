import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { FileUploadService } from './file-upload.service';
import { FileValidationService } from '@app/shared/validation/file-validation.service';
import { UploadPathConfig } from '@app/shared/config/upload-path.config';

@Module({
  imports: [ConfigModule],
  providers: [FileUploadService, FileValidationService, UploadPathConfig],
  exports: [FileUploadService, FileValidationService, UploadPathConfig],
})
export class FileUploadModule {}