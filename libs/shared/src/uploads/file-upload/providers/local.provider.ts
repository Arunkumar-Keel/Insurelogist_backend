import { FileStorageProvider, FileUploadResult, UploadOptions } from '@app/shared/interfaces/file-upload.interface';
import { promises as fs } from 'fs';
import { join } from 'path';

export class LocalProvider implements FileStorageProvider {
  constructor(
    private baseUploadDir = join(process.cwd(), 'uploads'),
    private baseUrl = '/uploads'
  ) {}

  async upload(
    file: Buffer,
    filename: string,
    mimetype: string,
    options?: UploadOptions
  ): Promise<FileUploadResult> {
    const dirParts = [this.baseUploadDir];
    
    if (options?.module) {
      dirParts.push(options.module);
    }
    
    if (options?.subDirectory) {
      dirParts.push(options.subDirectory);
    }

    const uploadDir = join(...dirParts);
    const filepath = join(uploadDir, filename);

    // Create directory structure
    await fs.mkdir(uploadDir, { recursive: true });
    
    // Write file
    await fs.writeFile(filepath, file);

    // Build URL path
    const urlParts = [this.baseUrl];
    if (options?.module) urlParts.push(options.module);
    if (options?.subDirectory) urlParts.push(options.subDirectory);
    urlParts.push(filename);

    const relativePath = filepath.replace(this.baseUploadDir, '').replace(/\\/g, '/');

    return {
      url: urlParts.join('/'),
      key: relativePath,
      size: file.length,
      mimetype,
      module: options?.module,
      originalName: filename,
      uploadedAt: new Date(),
    };
  }

  async delete(key: string): Promise<void> {
    const filepath = join(this.baseUploadDir, key);
    await fs.unlink(filepath).catch(() => null);
    
    // Try to remove empty parent directories
    await this.cleanupEmptyDirectories(filepath);
  }

  async exists(key: string): Promise<boolean> {
    try {
      const filepath = join(this.baseUploadDir, key);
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
    } catch {
      // Ignore errors
    }
  }
}