import { FileStorageProvider, FileUploadResult } from '@app/shared/interfaces/file-upload.interface';
import { promises as fs } from 'fs';
import { join } from 'path';

export class LocalProvider implements FileStorageProvider {
  constructor(private uploadDir = join(process.cwd(), 'uploads')) {}

  async upload(file: Buffer, filename: string, mimetype: string): Promise<FileUploadResult> {
    const filepath = join(this.uploadDir, filename);
    await fs.mkdir(this.uploadDir, { recursive: true });
    await fs.writeFile(filepath, file);

    return {
      url: `/uploads/${filename}`,
      key: filepath,
      size: file.length,
      mimetype,
    };
  }

  async delete(key: string) {
    await fs.unlink(key).catch(() => null);
  }
}
