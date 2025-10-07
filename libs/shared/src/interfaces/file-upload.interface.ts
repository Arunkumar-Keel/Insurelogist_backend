// libs/shared/uploads/file-upload/file-upload.interface.ts
export interface FileUploadResult {
  url: string;       // Public or relative URL
  key: string;       // File identifier (S3 key or local path)
  size: number;      // File size in bytes
  mimetype: string;  // MIME type
}

export interface FileStorageProvider {
  upload(file: Buffer, filename: string, mimetype: string): Promise<FileUploadResult>;
  delete?(key: string): Promise<void>;  // optional
}
