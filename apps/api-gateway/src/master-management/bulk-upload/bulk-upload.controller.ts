import { Controller, Get, Post, Put, Delete, Param, Body, Query, UseInterceptors, UploadedFile } from '@nestjs/common';
import { BaseResponse, ResponseFactory } from '@app/shared';
import { ApiBody, ApiConsumes, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { FileInterceptor } from '@nestjs/platform-express';
import { BulkUploadService } from './bulk-upload.service';
import { BulkUploadDto } from '../dtos/bulk-upload.dto';

@ApiTags('Bulk Upload Master Management')
@Controller("reference")
export class BulkUploadController {
  constructor(private readonly vehicleService: BulkUploadService) {}

 @Post('/master/bulkUpload/:entity')
@ApiOperation({ summary: "Bulk data upload" })
@ApiConsumes('multipart/form-data')
    @ApiBody({
    description: 'File upload payload',
    type: BulkUploadDto,
  })
@UseInterceptors(FileInterceptor('file'))
async uploadFile(
  @Param('entity') entity: string,
  @UploadedFile() file: Express.Multer.File,
): Promise<BaseResponse<any>> {
  if (!file) {
      return ResponseFactory.error('No file uploaded', [], 400);
    }
  try {
    const result = await this.vehicleService.bulkUpload(entity, file);
    return ResponseFactory.success(result, `${entity} bulk upload processed successfully`);
  } catch (error: any) {
    console.error('BulkUpload error:', error);
    return ResponseFactory.internalError(
      `Bulk upload failed for ${entity}: ${error.message}`,
    );
  }
}

}