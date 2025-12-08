import {
  Controller,
  Post,
  Param,
  UploadedFile,
  UseInterceptors,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiConsumes,
  ApiBody,
  ApiParam,
  ApiResponse,
} from '@nestjs/swagger';
import { FileInterceptor } from '@nestjs/platform-express';
import { ResponseFactory } from '@app/shared';
import { InsurerBulkUploadService } from './bulk-upload.service';

interface BulkUploadResponse {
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

@ApiTags('Bulk Upload - Motor Insurer')
@Controller('reference/motor/insurer')
export class InsurerBulkUploadController {
  private readonly MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
  private readonly ALLOWED_EXTENSIONS = ['.csv', '.xlsx', '.xls'];

  constructor(
    private readonly bulkUploadService: InsurerBulkUploadService
  ) {}

  @Post('bulkUpload/:entity')
  @ApiOperation({
    summary: 'Bulk data upload for motor insurer entities',
    description: `Upload CSV or Excel file to bulk insert data. Maximum 10,000 rows per upload.
    
Available entities:
- insurer-bank
- insurer-bank-branch
- insurer-body-types
- insurer-body-style
- insurer-country
- insurer-financer
- insurer-state
- insurer-district
- insurer-city
- insurer-pincode
- insurer-make
- insurer-rto
- insurer-addon
- insurer-coverage
- insurer-discount
- insurer-PreviousInsurer
- insurer-keyValueCategory
- insurer-keyValueStore
- insurer-model
- insurer-variant`,
  })
  @ApiParam({
    name: 'entity',
    description: 'Entity name',
    example: 'insurer-bank',
  })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: {
          type: 'string',
          format: 'binary',
          description: 'CSV or Excel file (max 10MB, max 10,000 rows)',
        },
      },
      required: ['file'],
    },
  })
  @ApiResponse({
    status: 200,
    description: 'Upload completed successfully',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean' },
        message: { type: 'string' },
        insertedCount: { type: 'number' },
        failedCount: { type: 'number' },
        totalRows: { type: 'number' },
        processingTime: { type: 'number' },
        errors: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              row: { type: 'number' },
              message: { type: 'string' },
              errorType: { type: 'string' }
            }
          }
        }
      }
    }
  })
  @ApiResponse({
    status: 400,
    description: 'Bad request - invalid input',
  })
  @ApiResponse({
    status: 413,
    description: 'File size exceeds limit',
  })
  @ApiResponse({
    status: 500,
    description: 'Internal server error',
  })
  @UseInterceptors(FileInterceptor('file'))
  async uploadFile(
    @Param('entity') entity: string,
    @UploadedFile() file: Express.Multer.File,
  ): Promise<BulkUploadResponse> {
    try {
      // Validate file presence
      if (!file) {
        throw ResponseFactory.badRequest('No file uploaded');
      }

      // Validate entity
      if (!entity || entity.trim() === '') {
        throw ResponseFactory.badRequest('Entity parameter is required');
      }

      // Validate file type
      const fileExtension = file.originalname.toLowerCase().match(/\.[^.]+$/)?.[0];

      if (!fileExtension || !this.ALLOWED_EXTENSIONS.includes(fileExtension)) {
        throw ResponseFactory.badRequest(
          `Invalid file type. Allowed types: ${this.ALLOWED_EXTENSIONS.join(', ')}`
        );
      }

      // Validate file size
      if (file.size > this.MAX_FILE_SIZE) {
        throw ResponseFactory.payloadTooLarge(
          `File size (${(file.size / (1024 * 1024)).toFixed(2)}MB) exceeds maximum allowed size of ${this.MAX_FILE_SIZE / (1024 * 1024)}MB`
        );
      }

      // Validate file is not empty
      if (file.size === 0) {
        throw ResponseFactory.badRequest('Uploaded file is empty');
      }

      console.log(
        `[Gateway:BulkUpload] Processing upload - Entity: ${entity}, File: ${file.originalname}, Size: ${(file.size / 1024).toFixed(2)}KB`
      );

      // Forward to microservice via gRPC
      const result = await this.bulkUploadService.bulkUpload(entity, file);

      console.log(
        `[Gateway:BulkUpload] Completed - Success: ${result.success}, Inserted: ${result.insertedCount}, Failed: ${result.failedCount}, Time: ${result.processingTime}ms`
      );

      // Return formatted response
      const response: BulkUploadResponse = {
        success: result.success,
        message: result.message,
        insertedCount: result.insertedCount,
        failedCount: result.failedCount,
        totalRows: result.totalRows,
        processingTime: result.processingTime,
      };

      // Include error details if any
      if (result.errors && result.errors.length > 0) {
        response.errors = result.errors;

        // Log first few errors
        const errorsToLog = result.errors.slice(0, 3);
        console.error(`[Gateway:BulkUpload] First ${errorsToLog.length} errors:`, errorsToLog);

        if (result.errors.length > 3) {
          console.error(`[Gateway:BulkUpload] ... and ${result.errors.length - 3} more errors`);
        }
      }

      return response;
    } catch (error) {
      console.error('[Gateway:BulkUpload] Controller error:', error);

      // Re-throw ResponseFactory errors
      if (error?.status && error?.message) {
        throw error;
      }

      // Wrap unknown errors
      throw ResponseFactory.internalError(
        error instanceof Error ? error.message : 'Bulk upload failed'
      );
    }
  }

  // @Post('validateUpload/:entity')
  // @ApiOperation({
  //   summary: 'Validate upload without processing (dry-run)',
  //   description: 'Check if file is valid and identify errors before actual upload',
  // })
  // @ApiParam({
  //   name: 'entity',
  //   description: 'Entity name',
  //   example: 'insurer-bank',
  // })
  // @ApiConsumes('multipart/form-data')
  // @ApiBody({
  //   schema: {
  //     type: 'object',
  //     properties: {
  //       file: {
  //         type: 'string',
  //         format: 'binary',
  //       },
  //     },
  //     required: ['file'],
  //   },
  // })
  // @UseInterceptors(FileInterceptor('file'))
  // async validateUpload(
  //   @Param('entity') entity: string,
  //   @UploadedFile() file: Express.Multer.File,
  // ) {
  //   try {
  //     if (!file) {
  //       throw ResponseFactory.badRequest('No file uploaded');
  //     }

  //     if (!entity || entity.trim() === '') {
  //       throw ResponseFactory.badRequest('Entity parameter is required');
  //     }

  //     console.log(
  //       `[Gateway:BulkUpload] Validating upload - Entity: ${entity}, File: ${file.originalname}`
  //     );

  //     // Forward to microservice for validation
  //     const result = await this.bulkUploadService.validateUpload(entity, file);

  //     return {
  //       valid: result.valid,
  //       totalRows: result.totalRows,
  //       errorCount: result.errorCount,
  //       errors: result.errors,
  //       message: result.message,
  //     };
  //   } catch (error) {
  //     console.error('[Gateway:BulkUpload] Validation error:', error);

  //     if (error?.status && error?.message) {
  //       throw error;
  //     }

  //     throw ResponseFactory.internalError(
  //       error instanceof Error ? error.message : 'Validation failed'
  //     );
  //   }
  // }
}