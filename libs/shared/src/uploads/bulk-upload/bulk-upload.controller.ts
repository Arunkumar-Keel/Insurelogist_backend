// import { Controller, Post, UploadedFile, UseInterceptors, Param, BadRequestException } from '@nestjs/common';
// import { FileInterceptor } from '@nestjs/platform-express';
// import { BulkUploadService } from './bulk-upload.service';
// import type { Express } from 'express';

// @Controller('bulk-upload')
// export class BulkUploadController {
//   constructor(private readonly bulkUploadService: BulkUploadService) {}

// @Post(':entity')
// @UseInterceptors(FileInterceptor('file'))
// async uploadFile(
//   @Param('entity') entity: string,
//   @UploadedFile() file: Express.Multer.File,
// ): Promise<{ success: boolean; count?: number; }> {
//   if (!file) throw new BadRequestException('No file uploaded');
//   return this.bulkUploadService.handleUpload(entity, file.buffer, file.originalname);
// }

// }
 