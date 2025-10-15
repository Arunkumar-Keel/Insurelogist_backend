import { Controller, Get, Post, Put, Delete, Param, Body, Query, UseInterceptors, UploadedFile } from '@nestjs/common';
import { BaseResponse, ResponseFactory } from '@app/shared';
import { ApiConsumes, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { FileInterceptor } from '@nestjs/platform-express';
import { RpcException } from '@nestjs/microservices';
import { MasterManagementService } from './master-management.service';

@ApiTags("Master Management")
@Controller("reference")
export class MasterManagementController {
  constructor(private readonly vehicleService: MasterManagementService) {}

 @Post('/motor/master/bulkUpload/:entity')
@ApiOperation({ summary: "Bulk data upload" })
@ApiTags('Bulk Upload Master Management')
@ApiConsumes('multipart/form-data')
@UseInterceptors(FileInterceptor('file'))
async uploadFile(
  @Param('entity') entity: string,
  @UploadedFile() file: Express.Multer.File,
): Promise<BaseResponse<any>> {
  if (!file) throw new RpcException('No file uploaded');

  try {
    const result = await this.vehicleService.bulkUpload(entity, file);
    return ResponseFactory.success(result, `${entity} bulk upload processed successfully`);
  } catch (error: any) {
    console.error('BulkUpload error:', error);

    // Unified response
    const details = error.details || (error.errors ? error.errors : []);
    return ResponseFactory.error(
      `Bulk upload failed for ${entity}: ${error.message}`,
      details,
      400
    );
  }
}

}