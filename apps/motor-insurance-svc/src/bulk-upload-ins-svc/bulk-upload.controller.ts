// import { GrpcMethod, RpcException } from '@nestjs/microservices';
// import { Injectable } from '@nestjs/common';
// import { BulkUploadInsurerService } from './bulk-upload.service';
// import { BulkUploadResult } from '@app/shared/uploads/bulk-upload/bulk-upload.engine';

// interface BulkUploadGrpcRequest {
//   entity: string;
//   filename: string;
//   file: Buffer;
// }

// interface BulkUploadGrpcResponse {
//   success: boolean;
//   message: string;
//   insertedCount: number;
//   failedCount: number;
//   errors?: Array<{
//     row: number;
//     message: string;
//     errorType: string;
//   }>;
// }

// @Injectable()
// export class BulkUploadInsurerControllerGrpc {
//   constructor(private readonly bulkUploadService: BulkUploadInsurerService) {}

//   @GrpcMethod('MotorInsuranceService', 'BulkUploadInsurer')
//   async bulkUpload(data: BulkUploadGrpcRequest): Promise<BulkUploadGrpcResponse> {
//     try {
//       // Validate input
//       if (!data) {
//         throw new RpcException('Request data is required');
//       }

//       const { entity, filename, file } = data;

//       if (!entity || entity.trim() === '') {
//         throw new RpcException('Entity is required');
//       }

//       if (!filename || filename.trim() === '') {
//         throw new RpcException('Filename is required');
//       }

//       if (!file || file.length === 0) {
//         throw new RpcException('File buffer is empty or missing');
//       }

//       console.log(
//         `[BulkUpload] Starting upload for entity: ${entity}, filename: ${filename}, size: ${file.length} bytes`,
//       );

//       // const result: BulkUploadResult = await this.bulkUploadService.handleUpload(
//       //   entity,
//       //   file,
//       //   filename
//       // );

//       // Log summary
//       console.log(
//         `[BulkUpload] Completed for ${entity}: ` +
//         `inserted=${result.insertedCount}, failed=${result.failedCount}`
//       );

//       // Construct response message
//       let message: string;
//       if (result.success) {
//         message = `Successfully inserted ${result.insertedCount} records for ${entity}`;
//       } else {
//         message = `Partially completed: ${result.insertedCount} inserted, ${result.failedCount} failed for ${entity}`;
//       }

//       // Return structured response - always return success response, never throw for business logic errors
//       const response: BulkUploadGrpcResponse = {
//         success: result.success,
//         message,
//         insertedCount: result.insertedCount,
//         failedCount: result.failedCount,
//         errors: [] // Initialize empty array
//       };

//       // Include error details if any failures occurred (without row data)
//       if (result.errors && result.errors.length > 0) {
//         response.errors = result.errors.map(err => ({
//           row: err.row,
//           message: err.message,
//           errorType: err.errorType,
//         }));
        
//         // Log first few errors for debugging
//         const errorsToLog = result.errors.slice(0, 5);
//         console.error(`[BulkUpload] First ${errorsToLog.length} errors:`, errorsToLog);
        
//         if (result.errors.length > 5) {
//           console.error(`[BulkUpload] ... and ${result.errors.length - 5} more errors`);
//         }
//       }

//       return response;

//     } catch (err: any) {
//       console.error('[BulkUpload] gRPC error:', {
//         message: err.message,
//         errors: err.errors || err.error?.errors,
//         stack: err.stack,
//       });

//       // For RpcException with error details, return as successful response with errors
//       if (err instanceof RpcException) {
//         const errorPayload = err.getError();
        
//         // Type guard to check if errorPayload has errors array
//         if (
//           typeof errorPayload === 'object' && 
//           errorPayload !== null &&
//           'errors' in errorPayload &&
//           Array.isArray((errorPayload as any).errors)
//         ) {
//           const payload = errorPayload as { message?: string; errors: Array<{ row: number; message: string; errorType: string }> };
          
//           // Return as successful gRPC call but with business logic errors
//           return {
//             success: false,
//             message: payload.message || err.message,
//             insertedCount: 0,
//             failedCount: payload.errors.length,
//             errors: payload.errors
//           };
//         }
        
//         // For other RpcExceptions, still throw
//         throw err;
//       }

//       // Wrap other errors
//       throw new RpcException({
//         code: 'BULK_UPLOAD_ERROR',
//         message: err.message || 'Bulk upload failed',
//       });
//     }
//   }
// }