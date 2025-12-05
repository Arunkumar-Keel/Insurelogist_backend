import { Injectable, OnModuleInit, Inject } from '@nestjs/common';
import type { ClientGrpc } from '@nestjs/microservices';
import { Observable, firstValueFrom } from 'rxjs';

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
    if (!entity || entity.trim() === '') {
      throw new Error('Entity is required');
    }

    if (!file || !file.buffer) {
      throw new Error('File is required');
    }

    const request: BulkUploadGrpcRequest = {
      entity: entity.trim(),
      filename: file.originalname,
      file: Buffer.from(file.buffer),
    };

    return await firstValueFrom(
      this.grpcService.bulkUploadInsurer(request)
    );
  }
}