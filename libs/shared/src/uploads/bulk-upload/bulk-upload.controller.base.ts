import { 
  Post, 
  UploadedFile, 
  UseInterceptors, 
  Param, 
  BadRequestException 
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
  ): Promise<{ success: boolean; count?: number }> {
    if (!file) {
      throw new RpcException('No file uploaded');
    }

    return this.bulkUploadService.handleUpload(entity, file.buffer, file.originalname);
  }
}
