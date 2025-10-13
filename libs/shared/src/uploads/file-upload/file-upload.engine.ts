import { FileStorageProvider, FileUploadResult } from "@app/shared/interfaces/file-upload.interface";

export class FileUploadEngine {
  constructor(private provider: FileStorageProvider) {}

  async upload(file: Buffer, filename: string, mimetype: string): Promise<FileUploadResult> {
    return this.provider.upload(file, filename, mimetype);
  }

  async delete(key: string): Promise<void> {
    if (this.provider.delete) {
      await this.provider.delete(key);
    }
  }
}
