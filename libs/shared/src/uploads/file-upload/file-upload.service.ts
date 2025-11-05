import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { LocalProvider } from './providers/local.provider';
import { S3Provider } from './providers/s3.provider';
import { FileUploadResult, UploadOptions, FileUploadError, FileUploadErrorCode } from '@app/shared/interfaces/file-upload.interface';
import { FileUploadEngine } from './providers/file-upload.engine';
import { FileValidationService } from '@app/shared/validation/file-validation.service';
import { uploadConfig } from '@app/shared/config/upload.config';
import { UploadPathConfig } from '@app/shared/config/upload-path.config';

@Injectable()
export class FileUploadService {
  private readonly logger = new Logger(FileUploadService.name);
  private engine: FileUploadEngine;
  private pathConfig: UploadPathConfig;

  constructor(
    private configService: ConfigService,
    private validationService: FileValidationService,
  ) {
    this.pathConfig = new UploadPathConfig(configService);
    this.initializeEngine();
  }

  private initializeEngine(): void {
    const storageType = this.configService.get<string>('STORAGE_TYPE', 'local');
    
    switch (storageType) {
      case 's3':
        this.engine = new FileUploadEngine(this.createS3Provider());
        this.logger.log('Initialized with S3 provider');
        break;
      case 'local':
      default:
        this.engine = new FileUploadEngine(this.createLocalProvider());
        this.logger.log('Initialized with Local provider');
        break;
    }
  }

  private createS3Provider(): S3Provider {
    const bucket = this.configService.get<string>('AWS_S3_BUCKET', '');
    const accessKey = this.configService.get<string>('AWS_ACCESS_KEY_ID', '');
    const secretKey = this.configService.get<string>('AWS_SECRET_ACCESS_KEY', '');
    const region = this.configService.get<string>('AWS_REGION', 'us-east-1');

    return new S3Provider(bucket, accessKey, secretKey, region, this.pathConfig);
  }

  private createLocalProvider(): LocalProvider {
    const uploadDir = this.configService.get<string>('UPLOAD_BASE_DIR', 'uploads');
    return new LocalProvider(uploadDir, this.pathConfig);
  }

  async uploadFile(
    file: Express.Multer.File,
    module: string = 'default',
    isPublic: boolean = true,
  ): Promise<FileUploadResult> {
    try {
      const config = uploadConfig[module] || uploadConfig.default;
      
      await this.validationService.validate(file, config.validation);

      const sanitizedFilename = this.validationService.sanitizeFilename(file.originalname);

      const options: UploadOptions = {
        module,
        isPublic,
        metadata: {
          originalName: file.originalname,
        },
      };

      return await this.engine.upload(
        file.buffer,
        sanitizedFilename,
        file.mimetype,
        options,
      );
    } catch (error) {
      if (error instanceof FileUploadError) {
        throw error;
      }
      
      this.logger.error(`Unexpected error during file upload: ${error.message}`, error.stack);
      throw new FileUploadError(
        'File upload failed',
        FileUploadErrorCode.UPLOAD_FAILED,
        { originalError: error.message }
      );
    }
  }

  // ✅ Build URL from stored filename (called when fetching data)
  buildFileUrl(module: string, filename: string): string | null {
    if (!filename) return null;
    return this.pathConfig.buildPublicUrl(module, filename);
  }

  // ✅ Get storage key for deletion
  buildStorageKey(module: string, filename: string): string {
    return this.pathConfig.buildStoragePath(module, filename);
  }

  async deleteFile(module: string, filename: string): Promise<void> {
    if (!filename) return;
    
    const storageKey = this.buildStorageKey(module, filename);
    const exists = await this.engine.exists(storageKey);
    
    if (!exists) {
      this.logger.warn(`File not found for deletion: ${storageKey}`);
      return;
    }

    await this.engine.delete(storageKey);
    this.logger.log(`File deleted: ${storageKey}`);
  }

  async fileExists(module: string, filename: string): Promise<boolean> {
    if (!filename) return false;
    const storageKey = this.buildStorageKey(module, filename);
    return this.engine.exists(storageKey);
  }

  async getSignedUrl(module: string, filename: string, expiresIn: number = 3600): Promise<string | null> {
    if (!filename) return null;
    const storageKey = this.buildStorageKey(module, filename);
    return this.engine.getSignedUrl(storageKey, expiresIn);
  }
}