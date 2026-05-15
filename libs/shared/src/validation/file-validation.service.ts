// file-validation.service.ts
import { Injectable } from '@nestjs/common';
import { extname } from 'path';
import { v4 as uuidv4 } from 'uuid';
import { FileValidationConfig, FileUploadError, FileUploadErrorCode } from '@app/shared/interfaces/file-upload.interface';

@Injectable()
export class FileValidationService {
  async validate(file: Express.Multer.File, config: FileValidationConfig): Promise<void> {
    // Validate file size
    if (file.size > config.maxSize) {
      throw new FileUploadError(
        `File size ${file.size} bytes exceeds maximum allowed size of ${config.maxSize} bytes`,
        FileUploadErrorCode.FILE_TOO_LARGE,
        { fileSize: file.size, maxSize: config.maxSize }
      );
    }

    if (!config.allowedMimeTypes.includes(file.mimetype)) {
      throw new FileUploadError(
        `File type ${file.mimetype} is not allowed`,
        FileUploadErrorCode.INVALID_MIME_TYPE,
        { mimetype: file.mimetype, allowedTypes: config.allowedMimeTypes }
      );
    }

    // Validate file extension
    if (config.allowedExtensions) {
      const ext = extname(file.originalname).toLowerCase();
      if (!config.allowedExtensions.includes(ext)) {
        throw new FileUploadError(
          `File extension ${ext} is not allowed`,
          FileUploadErrorCode.INVALID_EXTENSION,
          { extension: ext, allowedExtensions: config.allowedExtensions }
        );
      }
    }

    // Custom validation
    if (config.customValidator) {
      const isValid = await config.customValidator(file);
      if (!isValid) {
        throw new FileUploadError(
          'File failed custom validation',
          FileUploadErrorCode.VALIDATION_FAILED
        );
      }
    }
  }

  sanitizeFilename(filename: string): string {
    const ext = extname(filename).toLowerCase();
    const baseName = filename
      .slice(0, filename.length - ext.length)  // strip extension
      .replace(/[^a-zA-Z0-9]/g, '_')           // replace special chars
      .replace(/_+/g, '_')                      // collapse consecutive underscores
      .slice(0, 50);                            // cap length
    return `${baseName}_${uuidv4()}${ext}`;
  }
}