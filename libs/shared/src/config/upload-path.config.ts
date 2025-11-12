import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class UploadPathConfig {
  constructor(private configService: ConfigService) {}

  // Get module directory path from env
  getModulePath(module: string): string {
    const envKey = `UPLOAD_${module.toUpperCase().replace('-', '_')}_DIR`;
    const defaultPath = module;
    return this.configService.get<string>(envKey, defaultPath);
  }

  buildStoragePath(module: string, filename: string): string {
    const modulePath = this.getModulePath(module);
    return `${modulePath}/${filename}`;
  }

  buildPublicUrl(module: string, filename: string): string | null {
    if (!filename) return null;
    
    const storageType = this.configService.get<string>('STORAGE_TYPE', 'local');
    
    if (storageType === 's3') {
      return this.buildS3Url(module, filename);
    }
    
    return this.buildLocalUrl(module, filename);
  }

  private buildS3Url(module: string, filename: string): string {
    const cdnUrl = this.configService.get<string>('AWS_CLOUDFRONT_URL');
    const bucket = this.configService.get<string>('AWS_S3_BUCKET');
    const region = this.configService.get<string>('AWS_REGION', 'us-east-1');
    const path = this.buildStoragePath(module, filename);

    if (cdnUrl) {
      return `${cdnUrl}/${path}`;
    }
    
    return `https://${bucket}.s3.${region}.amazonaws.com/${path}`;
  }

  private buildLocalUrl(module: string, filename: string): string {
    const baseUrl = this.configService.get<string>('STORAGE_BASE_URL', '/uploads');
    const path = this.buildStoragePath(module, filename);
    return `${baseUrl}/${path}`;
  }
}
