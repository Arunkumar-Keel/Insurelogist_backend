import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { FileUploadService } from './file-upload.service';

@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true })],
  providers: [FileUploadService],
  exports: [FileUploadService],
})
export class FileUploadModule {}
