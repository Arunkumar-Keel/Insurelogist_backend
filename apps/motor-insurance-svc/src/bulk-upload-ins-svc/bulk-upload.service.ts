// bulk-upload.service.ts
import { Injectable } from '@nestjs/common';
import { BULK_UPLOAD_CONFIG } from './bulk-upload.config';
import { HANDLER_REGISTRY } from './handler-registry';
import { BulkUploadEngine } from '@app/shared/uploads/bulk-upload/bulk-upload.engine';
import { PrismaService } from '../prisma/prisma.service';
import { HandlerContext } from './handlers.types';
import { DynamicGrpcValidationService } from '../../../../libs/grpc/dynamic-grpc-validation.service';

@Injectable()
export class BulkUploadInsurerService {
  private engine = new BulkUploadEngine();

  constructor(
    private readonly prisma: PrismaService,
    private readonly grpcValidator: DynamicGrpcValidationService,
  ) {}

  async handleUpload(entity: string, fileBuffer: Buffer, filename: string) {
    const handlerContext: HandlerContext = {
      prisma: this.prisma,
      grpcValidator: this.grpcValidator,
    };

    return this.engine.process(entity, fileBuffer, filename, BULK_UPLOAD_CONFIG, {
      checkForeignKey: async (fkConfig, values) => {
        const found = await this.prisma[fkConfig.table].findMany({
          where: { [fkConfig.field]: { in: values } },
          select: { [fkConfig.field]: true },
        });
        return new Set(found.map(x => x[fkConfig.field]));
      },

      runHandler: async (handlerName: string, row: any) => {
        const handlerFn = HANDLER_REGISTRY[handlerName];
        
        if (!handlerFn) {
          throw new Error(`Handler not found in registry: ${handlerName}`);
        }
        
        return handlerFn(handlerContext, row);
      },

      defaultInsert: (table, rows) =>
        this.prisma[table].createMany({ data: rows, skipDuplicates: true }),
    });
  }
}