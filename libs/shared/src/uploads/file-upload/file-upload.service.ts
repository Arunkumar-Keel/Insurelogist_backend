import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { LocalProvider } from './providers/local.provider';
import { S3Provider } from './providers/s3.provider';
import { FileUploadResult } from '@app/shared/interfaces/file-upload.interface';
import { FileUploadEngine } from './providers/file-upload.engine';

@Injectable()
export class FileUploadService {
  private engine: FileUploadEngine;

  constructor(private configService: ConfigService) {
    const env = this.configService.get<string>('NODE_ENV', 'development');

    if (env === 'production') {
      const bucket = this.configService.get<string>('AWS_S3_BUCKET', '');
      const accessKey = this.configService.get<string>('AWS_ACCESS_KEY_ID', '');
      const secretKey = this.configService.get<string>('AWS_SECRET_ACCESS_KEY', '');
      const region = this.configService.get<string>('AWS_REGION', '');

      this.engine = new FileUploadEngine(
        new S3Provider(bucket, accessKey, secretKey, region),
      );
    } else {
      const uploadDir = this.configService.get<string>('UPLOAD_DIR', 'uploads');
      this.engine = new FileUploadEngine(new LocalProvider(uploadDir));
    }
  }

  async uploadFile(file: Express.Multer.File): Promise<FileUploadResult> {
    return this.engine.upload(file.buffer, file.originalname, file.mimetype);
  }

  async deleteFile(key: string): Promise<void> {
    await this.engine.delete(key);
  }
}
