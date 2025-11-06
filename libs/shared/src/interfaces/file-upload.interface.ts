// file-upload.interface.ts
export interface FileUploadResult {
  filename: string;        // ✅ Only filename: "logo-abc123.png"
  module: string;          // ✅ Module: "make"
  storageKey: string;      // Full path for deletion: "master-management/make/logo-abc123.png"
  size: number;
  mimetype: string;
  originalName: string;
  uploadedAt: Date;
}

export interface FileStorageProvider {
  upload(file: Buffer, filename: string, mimetype: string, options?: UploadOptions): Promise<FileUploadResult>;
  delete(storageKey: string): Promise<void>;
  exists(storageKey: string): Promise<boolean>;
  getSignedUrl?(storageKey: string, expiresIn?: number): Promise<string>;
}

export interface UploadOptions {
  module?: string;
  isPublic?: boolean;
  metadata?: Record<string, string>;
}

export interface FileValidationConfig {
  maxSize: number; // in bytes
  allowedMimeTypes: string[];
  allowedExtensions?: string[];
  customValidator?: (file: Express.Multer.File) => Promise<boolean>;
}

export interface ModuleUploadConfig {
  [moduleName: string]: {
    validation: FileValidationConfig;
    directory?: string;
  };
}

export class FileUploadError extends Error {
  constructor(
    message: string,
    public code: string,
    public details?: any
  ) {
    super(message);
    this.name = 'FileUploadError';
  }
}

export enum FileUploadErrorCode {
  FILE_TOO_LARGE = 'FILE_TOO_LARGE',
  INVALID_MIME_TYPE = 'INVALID_MIME_TYPE',
  INVALID_EXTENSION = 'INVALID_EXTENSION',
  UPLOAD_FAILED = 'UPLOAD_FAILED',
  VALIDATION_FAILED = 'VALIDATION_FAILED',
  FILE_NOT_FOUND = 'FILE_NOT_FOUND',
}