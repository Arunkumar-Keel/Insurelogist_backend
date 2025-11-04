// config/upload.config.ts
import { ModuleUploadConfig } from '@app/shared/interfaces/file-upload.interface';

export const uploadConfig: ModuleUploadConfig = {
  users: {
    validation: {
      maxSize: 5 * 1024 * 1024, // 5MB
      allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
      allowedExtensions: ['.jpg', '.jpeg', '.png', '.webp'],
    },
    directory: 'avatars',
  },
  products: {
    validation: {
      maxSize: 10 * 1024 * 1024, // 10MB
      allowedMimeTypes: [
        'image/jpeg',
        'image/png',
        'image/webp',
        'image/gif',
      ],
      allowedExtensions: ['.jpg', '.jpeg', '.png', '.webp', '.gif'],
    },
    directory: 'products',
  },
  documents: {
    validation: {
      maxSize: 50 * 1024 * 1024, // 50MB
      allowedMimeTypes: [
        'application/pdf',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'application/vnd.ms-excel',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      ],
      allowedExtensions: ['.pdf', '.doc', '.docx', '.xls', '.xlsx'],
    },
    directory: 'documents',
  },
  videos: {
    validation: {
      maxSize: 100 * 1024 * 1024, // 100MB
      allowedMimeTypes: ['video/mp4', 'video/mpeg', 'video/webm'],
      allowedExtensions: ['.mp4', '.mpeg', '.webm'],
    },
    directory: 'videos',
  },
  default: {
    validation: {
      maxSize: 10 * 1024 * 1024, // 10MB
      allowedMimeTypes: ['image/jpeg', 'image/png', 'application/pdf'],
      allowedExtensions: ['.jpg', '.jpeg', '.png', '.pdf'],
    },
    directory: 'general',
  },
};

// Helper function to get file size in human readable format
export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
}