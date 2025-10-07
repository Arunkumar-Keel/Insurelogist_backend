import { GrpcMethod, RpcException } from '@nestjs/microservices';
import { Injectable } from '@nestjs/common';
import { BulkUploadInsurerService } from './bulk-upload.service';

@Injectable()
export class BulkUploadInsurerControllerGrpc {
  constructor(private readonly bulkUploadService: BulkUploadInsurerService) {}

  @GrpcMethod('MotorInsuranceService', 'BulkUploadInsurer')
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
      throw new RpcException({
        message: err.message || 'Bulk upload failed',
      });
    }
  }
}
