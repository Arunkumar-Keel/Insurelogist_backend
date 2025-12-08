import { Injectable } from '@nestjs/common';
import { RpcException } from '@nestjs/microservices';
import { PrismaService } from '../prisma/prisma.service';
import { ResponseFactory } from '@app/shared';
import { BulkUploadEngine, BulkUploadResult } from '@app/shared/uploads/bulk-upload/bulk-upload.engine';
import { BULK_UPLOAD_CONFIG } from './bulk-upload.config';
import { HANDLER_REGISTRY } from './handler-registry';
import { HandlerContext } from './handlers.types';
import { DynamicGrpcValidationService } from '../../../../libs/grpc/dynamic-grpc-validation.service';

@Injectable()
export class BulkUploadInsurerService {
  private engine = new BulkUploadEngine();

  constructor(
    private readonly prisma: PrismaService,
    private readonly grpcValidator: DynamicGrpcValidationService,
  ) {}

  /**
   * Handle bulk upload with transaction support
   * All-or-nothing: if any record fails, entire upload rolls back
   */
  async handleUpload(
    entity: string,
    fileBuffer: Buffer,
    filename: string
  ): Promise<BulkUploadResult> {
    // Validate entity exists in config
    if (!BULK_UPLOAD_CONFIG[entity]) {
      throw ResponseFactory.badRequest(
        `Invalid entity: ${entity}. Available entities: ${Object.keys(BULK_UPLOAD_CONFIG).join(', ')}`
      );
    }

    try {
      // Wrap in Prisma transaction for atomicity
      return await this.prisma.$transaction(
        async (tx) => {
          const handlerContext: HandlerContext = {
            prisma: tx,
            grpcValidator: this.grpcValidator,
          };

          return await this.engine.process(
            entity,
            fileBuffer,
            filename,
            BULK_UPLOAD_CONFIG,
            {
              // Foreign key validation
              checkForeignKey: async (fkConfig, values) => {
                try {
                  const found = await tx[fkConfig.table].findMany({
                    where: {
                      [fkConfig.field]: { in: values },
                      isDeleted: false,
                    },
                    select: { [fkConfig.field]: true },
                  });

                  return new Set(found.map(x => x[fkConfig.field]));
                } catch (error) {
                  throw ResponseFactory.internalError(
                    `Failed to validate foreign key in ${fkConfig.table}.${fkConfig.field}: ${
                      error instanceof Error ? error.message : 'Unknown error'
                    }`
                  );
                }
              },

              // Handler execution
              runHandler: async (handlerName: string, row: any) => {
                const handlerFn = HANDLER_REGISTRY[handlerName];

                if (!handlerFn) {
                  throw ResponseFactory.internalError(
                    `Handler not found in registry: ${handlerName}`
                  );
                }

                try {
                  return await handlerFn(handlerContext, row);
                } catch (error) {
                  // Let errors bubble up to trigger transaction rollback
                  throw error;
                }
              },

              // Default bulk insert
              defaultInsert: async (table, rows) => {
                try {
                  return await tx[table].createMany({
                    data: rows,
                    skipDuplicates: false,
                  });
                } catch (error) {
                  if (error?.code === 'P2002') {
                    throw ResponseFactory.conflict(
                      `Duplicate entry detected: ${error?.meta?.target?.join(', ')}`
                    );
                  }
                  
                  throw ResponseFactory.internalError(
                    `Database insert failed: ${error instanceof Error ? error.message : 'Unknown error'}`
                  );
                }
              },

              // Processing options
              batchSize: 500, // Process 500 rows at a time
              continueOnError: false, // Stop on first error (for transaction consistency)
              maxConcurrent: 5, // Max 5 concurrent operations
            }
          );
        },
        {
          maxWait: 30000, // 30 seconds max wait for transaction
          timeout: 300000, // 5 minutes timeout for large uploads (10k rows)
          isolationLevel: 'Serializable', // Highest isolation for consistency
        }
      );
    } catch (error) {
      console.error('[BulkUpload] Transaction failed:', error);

      // Handle specific error types
      if (error instanceof RpcException) {
        throw error;
      }

      // Prisma transaction timeout
      if (error?.code === 'P2024') {
        throw ResponseFactory.requestTimeout(
          'Upload processing exceeded time limit. Please try with smaller batches.'
        );
      }

      // Connection errors
      if (error?.code === 'P1001' || error?.code === 'P1002') {
        throw ResponseFactory.serviceUnavailable(
          'Database connection failed. Please try again later.'
        );
      }

      // Generic error
      throw ResponseFactory.internalError(
        `Bulk upload failed: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }

  /**
   * Validate upload without processing (dry-run)
   */
async validateUpload(
  entity: string,
  fileBuffer: Buffer,
  filename: string
): Promise<{ valid: boolean; errors: any[]; totalRows: number }> {
  if (!BULK_UPLOAD_CONFIG[entity]) {
    throw ResponseFactory.badRequest(
      `Invalid entity: ${entity}. Available entities: ${Object.keys(BULK_UPLOAD_CONFIG).join(', ')}`
    );
  }

  try {
    console.log(`[Validation] Starting for entity: ${entity}, file: ${filename}`);
    
    const result = await this.engine.process(
      entity,
      fileBuffer,
      filename,
      BULK_UPLOAD_CONFIG,
      {
        checkForeignKey: async (fkConfig, values) => {
          try {
            console.log(`[Validation:FK] Checking ${fkConfig.table}.${fkConfig.field}`);
            console.log(`[Validation:FK] Values to check: ${values.length}`);
            console.log(`[Validation:FK] Sample values:`, values.slice(0, 3));

            // ✅ Check if table exists in Prisma client
            if (!this.prisma[fkConfig.table]) {
              const availableTables = Object.keys(this.prisma).filter(
                key => typeof this.prisma[key] === 'object' && this.prisma[key].findMany
              );
              
              console.error(
                `[Validation:FK] Table "${fkConfig.table}" not found in Prisma client!`
              );
              console.error(
                `[Validation:FK] Available tables:`, 
                availableTables.slice(0, 10)
              );
              
              throw new Error(
                `Invalid table name in config: "${fkConfig.table}". ` +
                `Check BULK_UPLOAD_CONFIG foreignKeys. ` +
                `Available tables: ${availableTables.join(', ')}`
              );
            }

            // ✅ Execute query
            const found = await this.prisma[fkConfig.table].findMany({
              where: {
                [fkConfig.field]: { in: values },
                isDeleted: false,
              },
              select: { [fkConfig.field]: true },
            });

            console.log(
              `[Validation:FK] Found ${found.length}/${values.length} valid references`
            );

            return new Set(found.map(x => x[fkConfig.field]));
          } catch (error) {
            console.error(`[Validation:FK] Error checking ${fkConfig.table}:`, error);
            
            // Provide detailed error message
            throw new Error(
              `Foreign key validation failed for ${fkConfig.table}.${fkConfig.field}: ${
                error instanceof Error ? error.message : 'Unknown error'
              }`
            );
          }
        },

        // Don't actually run handlers in validation mode
        runHandler: async (handlerName: string, row: any) => {
          console.log(`[Validation:Handler] Skipping handler: ${handlerName}`);
          return Promise.resolve();
        },

        // Don't actually insert
        defaultInsert: async (table, rows) => {
          console.log(`[Validation:Insert] Skipping insert for ${table}: ${rows.length} rows`);
          return { count: rows.length };
        },

        batchSize: 1000,
        continueOnError: true, // Continue to collect all validation errors
      }
    );

    console.log(
      `[Validation] Completed - Valid: ${result.success}, Total: ${result.totalRows}, Errors: ${result.errors.length}`
    );

    return {
      valid: result.success,
      errors: result.errors,
      totalRows: result.totalRows,
    };
  } catch (error) {
    console.error('[Validation] Failed:', error);
    
    // If it's already an RpcException, re-throw
    if (error instanceof RpcException) {
      throw error;
    }

    throw ResponseFactory.internalError(
      `Validation failed: ${error instanceof Error ? error.message : 'Unknown error'}`
    );
  }
}

}
