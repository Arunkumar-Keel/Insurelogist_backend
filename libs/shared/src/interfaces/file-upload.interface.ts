export interface FileUploadResult {
  url: string;
  key: string;
  size: number;
  mimetype: string;
  module?: string;
  originalName?: string;
  uploadedAt?: Date;
}

export interface FileStorageProvider {
  upload(file: Buffer, filename: string, mimetype: string, options?: UploadOptions): Promise<FileUploadResult>;
  delete(key: string): Promise<void>;
  exists?(key: string): Promise<boolean>;
  getSignedUrl?(key: string, expiresIn?: number): Promise<string>;
}

export interface UploadOptions {
  module?: string;
  subDirectory?: string;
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
    storageProvider?: 'local' | 's3' | 'custom';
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