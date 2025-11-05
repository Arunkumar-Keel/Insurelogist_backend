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
      this.logger.log(`Uploading file: ${filename} to module: ${options?.module || 'default'}`);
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
    if (this.provider.exists) {
      return this.provider.exists(storageKey);
    }
    return false;
  }

  async getSignedUrl(storageKey: string, expiresIn?: number): Promise<string | null> {
    if (this.provider.getSignedUrl) {
      return this.provider.getSignedUrl(storageKey, expiresIn);
    }
    return null;
  }
}