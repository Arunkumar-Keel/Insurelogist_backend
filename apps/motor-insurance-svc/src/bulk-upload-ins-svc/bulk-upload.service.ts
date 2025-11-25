import { Injectable } from '@nestjs/common';
import { BULK_UPLOAD_CONFIG } from './bulk-upload.config';
import { HANDLER_REGISTRY } from './handler-registry';
import { PrismaService } from '../prisma/prisma.service';
import { HandlerContext } from './handlers.types';
import { DynamicGrpcValidationService } from '../../../../libs/grpc/dynamic-grpc-validation.service';
import { RpcException } from '@nestjs/microservices';
import { BulkUploadEngine } from '@app/shared/uploads/bulk-upload/bulk-upload.engine';

@Injectable()
export class BulkUploadInsurerService {
  private engine = new BulkUploadEngine();

  constructor(
    private readonly prisma: PrismaService,
    private readonly grpcValidator: DynamicGrpcValidationService,
  ) {}

  // async handleUpload(entity: string, fileBuffer: Buffer, filename: string) {
  //   // Wrap everything in a transaction for ALL-OR-NOTHING behavior
  //   return await this.prisma.$transaction(async (tx) => {
  //     const handlerContext: HandlerContext = {
  //       prisma: tx, // Use transaction client
  //       grpcValidator: this.grpcValidator,
  //     };

  //     try {
  //       return await this.engine.process(
  //         entity,
  //         fileBuffer,
  //         filename,
  //         BULK_UPLOAD_CONFIG,
  //         {
  //           checkForeignKey: async (fkConfig, values) => {
  //             try {
  //               const found = await tx[fkConfig.table].findMany({
  //                 where: { [fkConfig.field]: { in: values } },
  //                 select: { [fkConfig.field]: true },
  //               });
  //               return new Set(found.map(x => x[fkConfig.field]));
  //             } catch (error) {
  //               throw new Error(
  //                 `Failed to check foreign key in ${fkConfig.table}.${fkConfig.field}: ${
  //                   error instanceof Error ? error.message : 'Unknown error'
  //                 }`
  //               );
  //             }
  //           },

  //           runHandler: async (handlerName: string, row: any) => {
  //             const handlerFn = HANDLER_REGISTRY[handlerName];

  //             if (!handlerFn) {
  //               throw new RpcException(`Handler not found in registry: ${handlerName}`);
  //             }

  //             try {
  //               return await handlerFn(handlerContext, row);
  //             } catch (error) {
  //               // Re-throw to trigger transaction rollback
  //               throw error;
  //             }
  //           },

  //           defaultInsert: async (table, rows) => {
  //             try {
  //               return await tx[table].createMany({
  //                 data: rows,
  //                 skipDuplicates: true
  //               });
  //             } catch (error) {
  //               throw new Error(
  //                 `Database insert failed: ${error instanceof Error ? error.message : 'Unknown error'}`
  //               );
  //             }
  //           },
  //         }
  //       );
  //     } catch (error) {
  //       // Log the error for debugging
  //       console.error('Bulk upload failed (transaction will rollback):', error);
        
  //       // Re-throw to rollback transaction
  //       throw error;
  //     }
  //   }, {
  //     maxWait: 30000, // 30 seconds max wait for transaction
  //     timeout: 120000, // 2 minutes timeout for large uploads
  //   }).catch((error) => {
  //     // Log the error for debugging
  //     console.error('Transaction rollback occurred:', error);
      
  //     // Re-throw RpcExceptions as-is
  //     if (error instanceof RpcException) {
  //       throw error;
  //     }
      
  //     // Wrap other errors in RpcException
  //     throw new RpcException({
  //       message: 'Bulk upload processing failed (all changes rolled back)',
  //       details: error instanceof Error ? error.message : 'Unknown error'
  //     });
  //   });
  // }
}