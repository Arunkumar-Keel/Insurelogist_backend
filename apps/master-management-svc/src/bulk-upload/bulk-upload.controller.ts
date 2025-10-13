import { GrpcMethod, RpcException } from '@nestjs/microservices';
import { Injectable } from '@nestjs/common';
import { BulkUploadService } from './bulk-upload.service';

@Injectable()
export class BulkUploadControllerGrpc {
  constructor(private readonly bulkUploadService: BulkUploadService) {}

  @GrpcMethod('MasterManagementService', 'BulkUpload')
  async bulkUpload(data: { entity: string; filename: string; file: Buffer }) {
    try {
      const { entity, filename, file } = data;

      console.log(
        `Uploading ${filename} for entity ${entity}, size: ${file.length} bytes`,
      );

      const result = await this.bulkUploadService.handleUpload(entity, file, filename);

      return {
        success: true,
        message: `${result.count || 0} records inserted for ${entity}`,
        insertedCount: result.count || 0,
      };
    } catch (err: any) {
       console.error('BulkUpload gRPC error:', err);

      // Wrap the error object as a JSON string so details survive gRPC
      throw new RpcException({
        message: err?.message || 'Bulk upload failed',
        details: err?.details || err?.error?.details || [],
      });
    }
  }
}
