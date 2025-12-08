import { Injectable, OnModuleInit, Inject } from '@nestjs/common';
import type { ClientGrpc } from '@nestjs/microservices';
import { Observable, firstValueFrom, timeout, catchError } from 'rxjs';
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

interface BulkUploadInsurerMicroservice {
  bulkUploadInsurer(data: BulkUploadGrpcRequest): Observable<BulkUploadGrpcResponse>;
  validateUploadInsurer(data: ValidateUploadGrpcRequest): Observable<ValidateUploadGrpcResponse>;
}

@Injectable()
export class InsurerBulkUploadService implements OnModuleInit {
  private grpcService: BulkUploadInsurerMicroservice;
  private readonly GRPC_TIMEOUT = 600000; // 10 minutes for large uploads

  constructor(
    @Inject('MOTOR_INSURANCE') private readonly client: ClientGrpc
  ) {}

  onModuleInit() {
    this.grpcService = this.client.getService<BulkUploadInsurerMicroservice>(
      'MotorInsuranceService'
    );
  }

  /**
   * Send bulk upload request to microservice via gRPC
   */
  async bulkUpload(
    entity: string,
    file: Express.Multer.File
  ): Promise<BulkUploadGrpcResponse> {
    // Validate inputs
    if (!entity || entity.trim() === '') {
      throw ResponseFactory.badRequest('Entity is required');
    }

    if (!file || !file.buffer) {
      throw ResponseFactory.badRequest('File is required');
    }

    // Prepare gRPC request
    const request: BulkUploadGrpcRequest = {
      entity: entity.trim(),
      filename: file.originalname,
      file: Buffer.from(file.buffer),
    };

    try {
      console.log(
        `[Gateway:gRPC] Sending bulk upload to microservice - Entity: ${entity}, Size: ${file.buffer.length} bytes`
      );

      // Send to microservice with timeout
      const result = await firstValueFrom(
        this.grpcService.bulkUploadInsurer(request).pipe(
          timeout(this.GRPC_TIMEOUT),
          catchError((error) => {
            console.error('[Gateway:gRPC] Error from microservice:', error);
            throw error;
          })
        )
      );

      console.log(
        `[Gateway:gRPC] Received response from microservice - Success: ${result.success}, Inserted: ${result.insertedCount}`
      );

      return result;
    } catch (error: any) {
      console.error('[Gateway:gRPC] Failed to communicate with microservice:', error);

      // Handle gRPC timeout
      if (error.name === 'TimeoutError') {
        throw ResponseFactory.requestTimeout(
          'Upload processing exceeded time limit. Please try with smaller batches.'
        );
      }

      // Handle gRPC connection errors
      if (error.code === 'UNAVAILABLE' || error.code === 14) {
        throw ResponseFactory.serviceUnavailable(
          'Microservice is currently unavailable. Please try again later.'
        );
      }

      // Handle gRPC errors with details
      if (error.details) {
        throw ResponseFactory.internalError(error.details);
      }

      // Generic error
      throw ResponseFactory.internalError(
        error instanceof Error ? error.message : 'Failed to process bulk upload'
      );
    }
  }

  // /**
  //  * Send validation request to microservice via gRPC
  //  */
  // async validateUpload(
  //   entity: string,
  //   file: Express.Multer.File
  // ): Promise<ValidateUploadGrpcResponse> {
  //   // Validate inputs
  //   if (!entity || entity.trim() === '') {
  //     throw ResponseFactory.badRequest('Entity is required');
  //   }

  //   if (!file || !file.buffer) {
  //     throw ResponseFactory.badRequest('File is required');
  //   }

  //   // Prepare gRPC request
  //   const request: ValidateUploadGrpcRequest = {
  //     entity: entity.trim(),
  //     filename: file.originalname,
  //     file: Buffer.from(file.buffer),
  //   };

  //   try {
  //     console.log(
  //       `[Gateway:gRPC] Sending validation to microservice - Entity: ${entity}`
  //     );

  //     // Send to microservice with timeout (shorter for validation)
  //     const result = await firstValueFrom(
  //       this.grpcService.validateUploadInsurer(request).pipe(
  //         timeout(60000), // 1 minute for validation
  //         catchError((error) => {
  //           console.error('[Gateway:gRPC] Validation error from microservice:', error);
  //           throw error;
  //         })
  //       )
  //     );

  //     console.log(
  //       `[Gateway:gRPC] Received validation response - Valid: ${result.valid}, Errors: ${result.errorCount}`
  //     );

  //     return result;
  //   } catch (error: any) {
  //     console.error('[Gateway:gRPC] Failed to validate with microservice:', error);

  //     // Handle timeouts and connection errors
  //     if (error.name === 'TimeoutError') {
  //       throw ResponseFactory.requestTimeout('Validation exceeded time limit.');
  //     }

  //     if (error.code === 'UNAVAILABLE' || error.code === 14) {
  //       throw ResponseFactory.serviceUnavailable(
  //         'Microservice is currently unavailable. Please try again later.'
  //       );
  //     }

  //     if (error.details) {
  //       throw ResponseFactory.internalError(error.details);
  //     }

  //     throw ResponseFactory.internalError(
  //       error instanceof Error ? error.message : 'Failed to validate upload'
  //     );
  //   }
  // }
}
