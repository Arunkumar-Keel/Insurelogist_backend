export interface FileUploadResult {
  filename: string;        // Just the filename
  storageKey: string;      // Full path for operations
  size: number;
  mimetype: string;
  originalName: string;
  uploadedAt: Date;
  url?: string; 
}

export interface FileStorageProvider {
  upload(file: Buffer, filename: string, mimetype: string, options?: UploadOptions): Promise<FileUploadResult>;
  delete(storageKey: string): Promise<void>;
  exists(storageKey: string): Promise<boolean>;
  getSignedUrl?(storageKey: string, expiresIn?: number): Promise<string>;
}

export interface UploadOptions {
  uploadPath?: string;     // Path from .env
  isPublic?: boolean;
  metadata?: Record<string, string>;
}

export interface FileValidationConfig {
  maxSize: number;
  allowedMimeTypes: string[];
  allowedExtensions?: string[];
  customValidator?: (file: Express.Multer.File) => Promise<boolean>;
}

export interface ModuleUploadConfig {
  [moduleName: string]: {
    validation: FileValidationConfig;
  };
}

export class FileUploadError extends Error {
  constructor(
    message: string,
    public code: FileUploadErrorCode,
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
  DELETE_FAILED = 'DELETE_FAILED',
  VALIDATION_FAILED = 'VALIDATION_FAILED',
  FILE_NOT_FOUND = 'FILE_NOT_FOUND',
  SIGNED_URL_FAILED = 'SIGNED_URL_FAILED',
  INVALID_CONFIG = 'INVALID_CONFIG',
}