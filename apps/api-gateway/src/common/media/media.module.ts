import { Module } from '@nestjs/common';
import { MediaController } from './media.controller';
import { MediaService } from './media.service';
import { FileUploadModule } from '@app/shared/uploads/file-upload/file-upload.module';
import { HttpModule } from '@nestjs/axios';

@Module({
  imports: [FileUploadModule, HttpModule],
  controllers: [MediaController],
  providers: [MediaService],
  exports: [MediaService],
})
export class MediaModule {}
