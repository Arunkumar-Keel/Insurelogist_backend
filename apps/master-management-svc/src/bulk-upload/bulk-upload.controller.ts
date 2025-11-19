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
      // Validation - these throw immediately, so no code after them executes
      if (!data) {
        ResponseFactory.badRequest('Request data is required');
      }
      
      const { entity, filename, file } = data;

      if (!entity || entity.trim() === '') {
        ResponseFactory.badRequest('Entity is required');
      }

      if (!filename || filename.trim() === '') {
        ResponseFactory.badRequest('Filename is required');
      }

      if (!file || file.length === 0) {
        ResponseFactory.badRequest('File buffer is empty or missing');
      }

      console.log(
        `[BulkUpload] Starting upload for entity: ${entity}, filename: ${filename}, size: ${file.length} bytes`,
      );

      const result: BulkUploadResult = await this.bulkUploadService.handleUpload(
        entity,
        file,
        filename
      );

      let message: string;
      if (result.success) {
        message = `Successfully inserted ${result.insertedCount} records for ${entity}`;
      } else {
        message = `Partially completed: ${result.insertedCount} inserted, ${result.failedCount} failed for ${entity}`;
      }

      const response: BulkUploadGrpcResponse = {
        success: result.success,
        message,
        insertedCount: result.insertedCount,
        failedCount: result.failedCount,
        errors: [] 
      };

      if (result.errors && result.errors.length > 0) {
        response.errors = result.errors.map(err => ({
          row: err.row,
          message: err.message,
          errorType: err.errorType,
        }));
        
        const errorsToLog = result.errors.slice(0, 5);
        console.error(`[BulkUpload] First ${errorsToLog.length} errors:`, errorsToLog);
        
        if (result.errors.length > 5) {
          console.error(`[BulkUpload] ... and ${result.errors.length - 5} more errors`);
        }
      }

      return response;

    } catch (err: any) {
      console.error('[BulkUpload] gRPC error:', {
        message: err.message,
        error: err.error,
        stack: err.stack,
      });

      // Handle RpcException thrown by ResponseFactory
      if (err instanceof RpcException) {
        const errorPayload = err.getError();
        
        // Check if it's a structured error from ResponseFactory
        if (
          typeof errorPayload === 'object' && 
          errorPayload !== null &&
          'success' in errorPayload &&
          'message' in errorPayload
        ) {
          // Type assertion for the payload structure
          const payload = errorPayload as { 
            success: boolean;
            message: string; 
            errors?: Array<{ code: string; message: string }>;
            statusCode?: number;
          };
          
          // Check if there are validation/business errors with proper type checking
          const hasErrors = payload.errors && Array.isArray(payload.errors);
          
          if (hasErrors) {
            // Convert ErrorDetail format to BulkUpload error format
            const mappedErrors = payload.errors!.map((err, index) => ({
              row: index + 1,
              message: err.message,
              errorType: err.code,
            }));
            
            return {
              success: false,
              message: payload.message,
              insertedCount: 0,
              failedCount: mappedErrors.length,
              errors: mappedErrors
            };
          }
          
          // For simple errors without details array
          return {
            success: false,
            message: payload.message,
            insertedCount: 0,
            failedCount: 1,
            errors: [{
              row: 0,
              message: payload.message,
              errorType: 'VALIDATION_ERROR',
            }]
          };
        }
        
        throw err;
      }

      // Wrap unexpected errors
      throw new RpcException({
        code: 'BULK_UPLOAD_ERROR',
        message: err.message || 'Bulk upload failed',
      });
    }
  }
}