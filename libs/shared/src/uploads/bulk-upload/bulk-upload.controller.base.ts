import { 
  Post, 
  UploadedFile, 
  UseInterceptors, 
  Param,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Express } from 'express';
import { BulkUploadServiceBase } from './bulk-upload.service.base';
import { RpcException } from '@nestjs/microservices';

export abstract class BulkUploadControllerBase {
  constructor(protected readonly bulkUploadService: BulkUploadServiceBase) {}

  @Post(':entity')
  @UseInterceptors(FileInterceptor('file'))
  async uploadFile(
    @Param('entity') entity: string,
    @UploadedFile() file: Express.Multer.File,
  ) {
    if (!file) {
      throw new RpcException('No file uploaded');
    }

    if (!entity || entity.trim() === '') {
      throw new RpcException('Entity parameter is required');
    }

    try {
      return await this.bulkUploadService.handleUpload(
        entity,
        file.buffer,
        file.originalname
      );
    } catch (error) {
      console.error('Upload endpoint error:', error);
            throw error;
    }
  }
}