import { Injectable } from '@nestjs/common';
import { BULK_UPLOAD_CONFIG as BulkUploadConfig } from './bulk-upload.config';
import * as Handlers from './bulk-upload.handlers';
import { BulkUploadEngine } from '@app/shared/uploads/bulk-upload/bulk-upload.engine';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class BulkUploadInsurerService {
  private engine = new BulkUploadEngine();

  constructor(private prisma: PrismaService) {}

  async handleUpload(entity: string, fileBuffer: Buffer, filename: string) {
    return this.engine.process(entity, fileBuffer, filename, BulkUploadConfig, {
      // 🔹 FK validation using Prisma
      checkForeignKey: async (fkConfig, values) => {
        const found = await this.prisma[fkConfig.table].findMany({
          where: { [fkConfig.field]: { in: values } },
          select: { [fkConfig.field]: true },
        });
        return new Set(found.map(x => x[fkConfig.field]));
      },

      // 🔹 Run custom handler
      runHandler: async (handlerName, row) => {
        if (typeof Handlers[handlerName] === 'function') {
          return Handlers[handlerName](this.prisma, row);
        }
        throw new Error(`Handler not implemented: ${handlerName}`);
      },

      // 🔹 Default Prisma insert
      defaultInsert: (table, rows) =>
        this.prisma[table].createMany({ data: rows, skipDuplicates: true }),
    });
  }
}
