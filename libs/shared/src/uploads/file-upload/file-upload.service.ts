import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { LocalProvider } from './providers/local.provider';
import { S3Provider } from './providers/s3.provider';
import { FileUploadResult, UploadOptions, FileUploadError, FileUploadErrorCode } from '@app/shared/interfaces/file-upload.interface';
import { FileUploadEngine } from './providers/file-upload.engine';
import { FileValidationService } from '@app/shared/validation/file-validation.service';
import { uploadConfig } from '@app/shared/config/upload.config';

@Injectable()
export class FileUploadService {
  private readonly logger = new Logger(FileUploadService.name);
  private engine: FileUploadEngine;

  constructor(
    private configService: ConfigService,
    private validationService: FileValidationService,
  ) {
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
    const cdnUrl = this.configService.get<string>('AWS_CLOUDFRONT_URL');

    return new S3Provider(bucket, accessKey, secretKey, region, cdnUrl);
  }

  private createLocalProvider(): LocalProvider {
    const uploadDir = this.configService.get<string>('UPLOAD_DIR', 'uploads');
    const baseUrl = this.configService.get<string>('UPLOAD_BASE_URL', '/uploads');
    
    return new LocalProvider(uploadDir, baseUrl);
  }

  async uploadFile(
    file: Express.Multer.File,
    module: string = 'default',
    subDirectory?: string,
    isPublic: boolean = true,
  ): Promise<FileUploadResult> {
    try {
      const config = uploadConfig[module] || uploadConfig.default;
      
      await this.validationService.validate(file, config.validation);

      const sanitizedFilename = this.validationService.sanitizeFilename(file.originalname);

      const options: UploadOptions = {
        module,
        subDirectory: subDirectory || config.directory,
        isPublic,
        metadata: {
          originalName: file.originalname,
          uploadedBy: 'system', // You can pass user info here
        },
      };

      // Upload file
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

  async uploadMultipleFiles(
    files: Express.Multer.File[],
    module: string = 'default',
    subDirectory?: string,
    isPublic: boolean = true,
  ): Promise<FileUploadResult[]> {
    const uploadPromises = files.map(file => 
      this.uploadFile(file, module, subDirectory, isPublic)
    );
    
    return Promise.all(uploadPromises);
  }

  async deleteFile(key: string): Promise<void> {
    const exists = await this.engine.exists(key);
    
    if (!exists) {
      throw new FileUploadError(
        'File not found',
        FileUploadErrorCode.FILE_NOT_FOUND,
        { key }
      );
    }

    await this.engine.delete(key);
  }

  async deleteMultipleFiles(keys: string[]): Promise<void> {
    const deletePromises = keys.map(key => this.deleteFile(key).catch(() => null));
    await Promise.all(deletePromises);
  }

  async fileExists(key: string): Promise<boolean> {
    return this.engine.exists(key);
  }

  async getSignedUrl(key: string, expiresIn: number = 3600): Promise<string | null> {
    return this.engine.getSignedUrl(key, expiresIn);
  }

  getModuleConfig(module: string) {
    return uploadConfig[module] || uploadConfig.default;
  }
}