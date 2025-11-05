import { FileStorageProvider, FileUploadResult, UploadOptions } from '@app/shared/interfaces/file-upload.interface';
import { promises as fs } from 'fs';
import { join } from 'path';
import { UploadPathConfig } from '@app/shared/config/upload-path.config';

export class LocalProvider implements FileStorageProvider {
  constructor(
    private baseUploadDir: string,
    private pathConfig: UploadPathConfig
  ) {}

  async upload(
    file: Buffer,
    filename: string,
    mimetype: string,
    options?: UploadOptions
  ): Promise<FileUploadResult> {
    const module = options?.module || 'default';
    const storageKey = this.pathConfig.buildStoragePath(module, filename);
    
    const filepath = join(this.baseUploadDir, storageKey);
    const uploadDir = join(filepath, '..');

    await fs.mkdir(uploadDir, { recursive: true });
    await fs.writeFile(filepath, file);

    return {
      filename,              // ✅ Only filename
      module,                // ✅ Module identifier
      storageKey,            // Full path for deletion
      size: file.length,
      mimetype,
      originalName: options?.metadata?.originalName || filename,
      uploadedAt: new Date(),
    };
  }

  async delete(storageKey: string): Promise<void> {
    const filepath = join(this.baseUploadDir, storageKey);
    await fs.unlink(filepath).catch(() => null);
    await this.cleanupEmptyDirectories(filepath);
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

  private async cleanupEmptyDirectories(filepath: string): Promise<void> {
    try {
      const dir = join(filepath, '..');
      if (dir === this.baseUploadDir) return;
      
      const files = await fs.readdir(dir);
      if (files.length === 0) {
        await fs.rmdir(dir);
        await this.cleanupEmptyDirectories(dir);
      }
    } catch {}
  }
}