import { FileStorageProvider, FileUploadResult, UploadOptions } from '@app/shared/interfaces/file-upload.interface';
import { ConfigService } from '@nestjs/config';
import { promises as fs } from 'fs';
import { join } from 'path';
import { Logger } from '@nestjs/common';

export class LocalProvider implements FileStorageProvider {
  private readonly logger = new Logger(LocalProvider.name);

  constructor(
    private baseUploadDir: string,
    private configService: ConfigService
  ) {}

  async upload(
    file: Buffer,
    filename: string,
    mimetype: string,
    options?: UploadOptions
  ): Promise<FileUploadResult> {
    const uploadPath = options?.uploadPath || 'default';
    const storageKey = `${uploadPath}/${filename}`;
    
    // Full filesystem path
    const filepath = join(this.baseUploadDir, uploadPath, filename);
    const uploadDir = join(filepath, '..');

    try {
      // Create directory if it doesn't exist
      await fs.mkdir(uploadDir, { recursive: true });
      
      // Write file
      await fs.writeFile(filepath, file);
      
      this.logger.log(`File saved to: ${filepath}`);

      return {
        filename,
        storageKey,
        size: file.length,
        mimetype,
        originalName: options?.metadata?.originalName || filename,
        uploadedAt: new Date(),
      };
    } catch (error) {
      this.logger.error(`Failed to save file: ${error.message}`);
      throw error;
    }
  }

  async delete(storageKey: string): Promise<void> {
    try {
      const filepath = join(this.baseUploadDir, storageKey);
      await fs.unlink(filepath);
      
      this.logger.log(`File deleted: ${filepath}`);
      
      // Cleanup empty directories
      await this.cleanupEmptyDirectories(filepath);
    } catch (error) {
      this.logger.error(`Failed to delete file: ${error.message}`);
      throw error;
    }
  }

  async exists(storageKey: string): Promise<boolean> {
    try {
      const filepath = join(this.baseUploadDir, storageKey);
      await fs.access(filepath);
      return true;
    } catch {
      return false;
    }
  }

  async readFile(storageKey: string): Promise<Buffer> {
    const filepath = join(this.baseUploadDir, storageKey);
    return fs.readFile(filepath);
  }

  private async cleanupEmptyDirectories(filepath: string): Promise<void> {
    try {
      const dir = join(filepath, '..');
      
      // Don't delete base upload directory
      if (dir === this.baseUploadDir || dir === join(this.baseUploadDir, '..')) {
        return;
      }
      
      const files = await fs.readdir(dir);
      
      if (files.length === 0) {
        await fs.rmdir(dir);
        this.logger.log(`Removed empty directory: ${dir}`);
        
        // Recursively cleanup parent directories
        await this.cleanupEmptyDirectories(dir);
      }
    } catch (error) {
      // Silently fail - directory cleanup is not critical
    }
  }
}