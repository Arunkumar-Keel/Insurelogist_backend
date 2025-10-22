import { Injectable, OnModuleInit, Inject } from '@nestjs/common';
import type { ClientGrpc } from '@nestjs/microservices';
import { Observable, firstValueFrom } from 'rxjs';
interface BulkUploadServiceGrpc {

  BulkUpload(data: { entity: string; filename: string; file: Buffer }): Observable<{
    success: boolean;
    message: string;
    insertedCount: number;
  }>;
}

@Injectable()
export class BulkUploadService implements OnModuleInit {
  private grpcService: BulkUploadServiceGrpc;

  constructor(@Inject('MASTER_MANAGEMENT') private readonly client: ClientGrpc) { }

  onModuleInit() {
    this.grpcService = this.client.getService<BulkUploadServiceGrpc>('MasterManagementService');
  }

  async bulkUpload(entity: string, file: Express.Multer.File) {
    const request = {
      entity,
      filename: file.originalname,
      file: Buffer.from(file.buffer)
    };

    return await firstValueFrom(this.grpcService.BulkUpload(request));
  }
}