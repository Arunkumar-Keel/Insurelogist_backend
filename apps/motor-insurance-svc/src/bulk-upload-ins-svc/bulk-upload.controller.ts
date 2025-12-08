import { GrpcMethod, RpcException } from '@nestjs/microservices';
import { Injectable } from '@nestjs/common';
import { BulkUploadInsurerService } from './bulk-upload.service';
import { BulkUploadResult } from '@app/shared/uploads/bulk-upload/bulk-upload.engine';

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
  totalRows: number;
  processingTime: number;
  errors?: Array<{
    row: number;
    message: string;
    errorType: string;
  }>;
}

interface ValidateUploadGrpcRequest {
  entity: string;
  filename: string;
  file: Buffer;
}

interface ValidateUploadGrpcResponse {
  valid: boolean;
  totalRows: number;
  errorCount: number;
  errors: Array<{
    row: number;
    message: string;
    errorType: string;
  }>;
  message: string;
}

@Injectable()
export class BulkUploadInsurerControllerGrpc {
  constructor(
    private readonly bulkUploadService: BulkUploadInsurerService
  ) {}

  @GrpcMethod('MotorInsuranceService', 'BulkUploadInsurer')
  async bulkUploadInsurer(data: BulkUploadGrpcRequest): Promise<BulkUploadGrpcResponse> {
    try {
      // Validate input
      if (!data) {
        throw new RpcException({
          code: 'INVALID_ARGUMENT',
          message: 'Request data is required',
        });
      }

      const { entity, filename, file } = data;

      if (!entity || entity.trim() === '') {
        throw new RpcException({
          code: 'INVALID_ARGUMENT',
          message: 'Entity is required',
        });
      }

      if (!filename || filename.trim() === '') {
        throw new RpcException({
          code: 'INVALID_ARGUMENT',
          message: 'Filename is required',
        });
      }

      if (!file || file.length === 0) {
        throw new RpcException({
          code: 'INVALID_ARGUMENT',
          message: 'File buffer is empty or missing',
        });
      }

      console.log(
        `[Microservice:BulkUpload] Starting - Entity: ${entity}, File: ${filename}, Size: ${file.length} bytes`
      );

      // Process upload with actual service
      const result: BulkUploadResult = await this.bulkUploadService.handleUpload(
        entity,
        file,
        filename
      );

      // Log summary
      console.log(
        `[Microservice:BulkUpload] Completed - Entity: ${entity}, Inserted: ${result.insertedCount}, Failed: ${result.failedCount}, Time: ${result.processingTime}ms`
      );

      // Construct response message
      let message: string;
      if (result.success) {
        message = `Successfully processed ${result.insertedCount} of ${result.totalRows} records for ${entity}`;
      } else {
        message = `Processing completed with errors: ${result.insertedCount} inserted, ${result.failedCount} failed out of ${result.totalRows} records`;
      }

      // Return structured response
      const response: BulkUploadGrpcResponse = {
        success: result.success,
        message,
        insertedCount: result.insertedCount,
        failedCount: result.failedCount,
        totalRows: result.totalRows,
        processingTime: result.processingTime,
        errors: [],
      };

      // Include error details if any (without sensitive row data)
      if (result.errors && result.errors.length > 0) {
        response.errors = result.errors.map(err => ({
          row: err.row,
          message: err.message,
          errorType: err.errorType,
        }));

        // Log first few errors for debugging
        const errorsToLog = result.errors.slice(0, 3);
        console.error(`[Microservice:BulkUpload] First ${errorsToLog.length} errors:`, errorsToLog);

        if (result.errors.length > 3) {
          console.error(`[Microservice:BulkUpload] ... and ${result.errors.length - 3} more errors`);
        }
      }

      return response;
    } catch (err: any) {
      console.error('[Microservice:BulkUpload] Error:', {
        message: err.message,
        code: err.code,
        stack: err.stack,
      });

      // For RpcException, throw as-is
      if (err instanceof RpcException) {
        throw err;
      }

      // Wrap other errors
      throw new RpcException({
        code: 'INTERNAL',
        message: err.message || 'Bulk upload failed',
        details: err.stack,
      });
    }
  }

  @GrpcMethod('MotorInsuranceService', 'ValidateUploadInsurer')
  async validateUploadInsurer(data: ValidateUploadGrpcRequest): Promise<ValidateUploadGrpcResponse> {
    try {
      // Validate input
      if (!data) {
        throw new RpcException({
          code: 'INVALID_ARGUMENT',
          message: 'Request data is required',
        });
      }

      const { entity, filename, file } = data;

      if (!entity || entity.trim() === '') {
        throw new RpcException({
          code: 'INVALID_ARGUMENT',
          message: 'Entity is required',
        });
      }

      if (!filename || filename.trim() === '') {
        throw new RpcException({
          code: 'INVALID_ARGUMENT',
          message: 'Filename is required',
        });
      }

      if (!file || file.length === 0) {
        throw new RpcException({
          code: 'INVALID_ARGUMENT',
          message: 'File buffer is empty or missing',
        });
      }

      console.log(
        `[Microservice:Validation] Starting - Entity: ${entity}, File: ${filename}`
      );

      // Validate with actual service
      const result = await this.bulkUploadService.validateUpload(
        entity,
        file,
        filename
      );

      console.log(
        `[Microservice:Validation] Completed - Valid: ${result.valid}, Total Rows: ${result.totalRows}, Errors: ${result.errors.length}`
      );

      const message = result.valid
        ? `File is valid with ${result.totalRows} rows`
        : `Found ${result.errors.length} errors in ${result.totalRows} rows`;

      return {
        valid: result.valid,
        totalRows: result.totalRows,
        errorCount: result.errors.length,
        errors: result.errors.slice(0, 100).map(err => ({
          row: err.row,
          message: err.message,
          errorType: err.errorType,
        })),
        message,
      };
    } catch (err: any) {
      console.error('[Microservice:Validation] Error:', {
        message: err.message,
        code: err.code,
        stack: err.stack,
      });

      // For RpcException, throw as-is
      if (err instanceof RpcException) {
        throw err;
      }

      // Wrap other errors
      throw new RpcException({
        code: 'INTERNAL',
        message: err.message || 'Validation failed',
        details: err.stack,
      });
    }
  }
}
