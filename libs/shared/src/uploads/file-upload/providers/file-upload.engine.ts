// providers/file-upload.engine.ts
import { FileStorageProvider, FileUploadResult, UploadOptions } from "@app/shared/interfaces/file-upload.interface";
import { Logger } from '@nestjs/common';

export class FileUploadEngine {
  private readonly logger = new Logger(FileUploadEngine.name);

  constructor(private provider: FileStorageProvider) {}

  async upload(
    file: Buffer,
    filename: string,
    mimetype: string,
    options?: UploadOptions
  ): Promise<FileUploadResult> {
    try {
      const uploadPath = options?.uploadPath || 'default';
this.logger.log(`Uploading file: ${filename} to path: ${uploadPath}`);
      const result = await this.provider.upload(file, filename, mimetype, options);
      this.logger.log(`File uploaded successfully: ${result.storageKey}`);
      return result;
    } catch (error) {
      this.logger.error(`File upload failed: ${error.message}`, error.stack);
      throw error;
    }
  }

  async delete(storageKey: string): Promise<void> {
    try {
      this.logger.log(`Deleting file: ${storageKey}`);
      if (this.provider.delete) {
        await this.provider.delete(storageKey);
        this.logger.log(`File deleted successfully: ${storageKey}`);
      }
    } catch (error) {
      this.logger.error(`File deletion failed: ${error.message}`, error.stack);
      throw error;
    }
  }

async exists(storageKey: string): Promise<boolean> {
  try {
    if (this.provider.exists) {
      return await this.provider.exists(storageKey);
    }
    this.logger.warn('Exists method not implemented by provider');
    return false;
  } catch (error) {
    this.logger.error(`File existence check failed: ${error.message}`);
    return false;
  }
}

  async getSignedUrl(storageKey: string, expiresIn?: number): Promise<string | null> {
    if (this.provider.getSignedUrl) {
      return this.provider.getSignedUrl(storageKey, expiresIn);
    }
    return null;
  }

  async readFile(storageKey: string): Promise<Buffer> {
    if (typeof (this.provider as any).readFile !== 'function') {
      throw new Error('readFile is not supported by the current storage provider');
    }
    return (this.provider as any).readFile(storageKey);
  }
}