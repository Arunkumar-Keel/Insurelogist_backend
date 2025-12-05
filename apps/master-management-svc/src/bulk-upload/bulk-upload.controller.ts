import { GrpcMethod, RpcException } from '@nestjs/microservices';
import { Injectable } from '@nestjs/common';
import { BulkUploadService } from './bulk-upload.service';
import { BulkUploadResult } from '@app/shared/uploads/bulk-upload/bulk-upload.engine';
import { ResponseFactory } from '@app/shared';

interface BulkUploadGrpcRequest {
  entity: string;
  filename: string;
  file: Buffer;
}

interface BulkUploadGrpcResponse {
  success: boolean;
  message: string;
  insertedCount: number;
  failedCount: number;
  errors?: Array<{
    row: number;
    message: string;
    errorType: string;
  }>;
}

@Injectable()
export class BulkUploadControllerGrpc {
  constructor(private readonly bulkUploadService: BulkUploadService) {}

  @GrpcMethod('MasterManagementService', 'BulkUpload')
  async bulkUpload(data: BulkUploadGrpcRequest): Promise<BulkUploadGrpcResponse> {
    try {
      if (!data) throw ResponseFactory.badRequest('Request data is required');

      const { entity, filename, file } = data;

      if (!entity?.trim()) throw ResponseFactory.badRequest('Entity is required');
      if (!filename?.trim()) throw ResponseFactory.badRequest('Filename is required');
      if (!file?.length) throw ResponseFactory.badRequest('File buffer is empty or missing');

      console.log(`[BulkUpload] Starting upload for entity: ${entity}, filename: ${filename}`);

      const result: BulkUploadResult = await this.bulkUploadService.handleUpload(
        entity,
        file,
        filename,
      );

      return {
        success: result.success,
        message: result.success
          ? `Successfully inserted ${result.insertedCount} records for ${entity}`
          : `Partially completed: ${result.insertedCount} inserted, ${result.failedCount} failed for ${entity}`,
        insertedCount: result.insertedCount,
        failedCount: result.failedCount,
        errors: result.errors?.map(err => ({
          row: err.row,
          message: err.message,
          errorType: err.errorType,
        })),
      };

    } catch (err: any) {
      console.error(`[BulkUpload] Error:`, err);

      if (err instanceof RpcException) {
        throw err; // Pass structured ResponseFactory errors directly
      }

      throw new RpcException({
        code: 'BULK_UPLOAD_ERROR',
        message: err.message || 'Bulk upload failed',
      });
    }
  }
}
