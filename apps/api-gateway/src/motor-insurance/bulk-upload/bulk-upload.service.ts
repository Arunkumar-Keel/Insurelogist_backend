import { Injectable, OnModuleInit, Inject } from '@nestjs/common';
import type { ClientGrpc } from '@nestjs/microservices';
import { Observable, firstValueFrom, timeout, catchError, throwError } from 'rxjs';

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

interface BulkUploadInsurerMaster {
  bulkUploadInsurer(data: BulkUploadGrpcRequest): Observable<BulkUploadGrpcResponse>;
}

@Injectable()
export class InsurerBulkUploadService implements OnModuleInit {
  private grpcService: BulkUploadInsurerMaster;
  private readonly GRPC_TIMEOUT_MS = 120000; // 2 minutes for large file processing

  constructor(
    @Inject('MOTOR_INSURANCE') private readonly client: ClientGrpc
  ) {}

  onModuleInit() {
    this.grpcService = this.client.getService<BulkUploadInsurerMaster>(
      'MotorInsuranceService'
    );
  }

  async bulkUpload(
    entity: string,
    file: Express.Multer.File
  ): Promise<BulkUploadGrpcResponse> {
    try {
      // Validate inputs
      if (!entity || entity.trim() === '') {
        throw new Error('Entity is required');
      }

      if (!file || !file.buffer) {
        throw new Error('File is required');
      }

      console.log(
        `[gRPC Client] Calling bulkUploadInsurer: entity=${entity}, ` +
        `filename=${file.originalname}, size=${file.size} bytes`
      );

      const request: BulkUploadGrpcRequest = {
        entity: entity.trim(),
        filename: file.originalname,
        file: Buffer.from(file.buffer),
      };

      // Call gRPC service with timeout and error handling
      const result = await firstValueFrom(
        this.grpcService.bulkUploadInsurer(request).pipe(
          timeout(this.GRPC_TIMEOUT_MS),
          catchError((error) => {
            console.error('[gRPC Client] Error calling bulkUploadInsurer:', error);
            
            // Handle timeout
            if (error.name === 'TimeoutError') {
              return throwError(
                () => new Error('Upload processing timed out. Please try with a smaller file.')
              );
            }

            // Extract error message from gRPC error
            const errorMessage = error?.details || error?.message || 'gRPC communication failed';

            return throwError(() => new Error(errorMessage));
          })
        )
      );

      console.log('[gRPC Client] bulkUploadInsurer response received:', {
        success: result.success,
        insertedCount: result.insertedCount,
        failedCount: result.failedCount,
        errorCount: result.errors?.length || 0
      });

      return result;

    } catch (error: any) {
      console.error('[gRPC Client] bulkUpload failed:', error);
      throw error;
    }
  }
}