import { 
  Controller, 
  Post, 
  Param, 
  UploadedFile, 
  UseInterceptors,
  BadRequestException,
  InternalServerErrorException
} from '@nestjs/common';
import { 
  ApiBody, 
  ApiConsumes, 
  ApiOperation, 
  ApiResponse, 
  ApiTags,
  ApiParam 
} from '@nestjs/swagger';
import { FileInterceptor } from '@nestjs/platform-express';
import { InsurerBulkUploadService } from './bulk-upload.service';

interface BulkUploadResponse {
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

@ApiTags('Bulk Upload Motor Insurer')
@Controller('reference')
export class InsurerBulkUploadController {
  constructor(
    private readonly insurerBulkUploadService: InsurerBulkUploadService
  ) {}

  @Post('/motor/insurer/bulkUpload/:entity')
  @ApiOperation({ 
    summary: 'Bulk data upload for motor insurer entities',
    description: 'Upload CSV or Excel file to bulk insert data for the specified entity'
  })
  @ApiParam({
    name: 'entity',
    description: 'Entity name to upload data for (e.g., insurerBank, policy, etc.)',
    example: 'insurerBank'
  })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: {
          type: 'string',
          format: 'binary',
          description: 'Upload Excel/CSV file for :insurer-bank ,insurer-bank-branch, insurer-body-types, insurer-body-style, insurer-country, insurer-financer, insurer-state,insurer-district, insurer-city, insurer-pincode, insurer-make, insurer-rto,  insurer-addon, insurer-coverage, insurer-discount, insurer-PreviousInsurer,  insurer-keyValueCategory, insurer-keyValueStore, insurer-model, insurer-variant'
        },
      },
      required: ['file'],
    },
  })
  @ApiResponse({
    status: 200,
    description: 'Upload completed successfully or with partial success',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        message: { type: 'string', example: 'Successfully inserted 150 records for insurerBank' },
        insertedCount: { type: 'number', example: 150 },
        failedCount: { type: 'number', example: 0 },
        errors: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              row: { type: 'number' },
              message: { type: 'string' },
              errorType: { type: 'string' }
            },
            required: ['row', 'message', 'errorType']
          }
        }
      },
      required: ['success', 'message', 'insertedCount', 'failedCount']
    }
  })
  @ApiResponse({
    status: 400,
    description: 'Bad request - invalid input or validation error'
  })
  @ApiResponse({
    status: 500,
    description: 'Internal server error - upload processing failed'
  })
  @UseInterceptors(FileInterceptor('file'))
  async uploadFile(
    @Param('entity') entity: string,
    @UploadedFile() file: Express.Multer.File,
  ): Promise<BulkUploadResponse> {
    try {
      // Validate inputs
      if (!file) {
        throw new BadRequestException('No file uploaded');
      }

      if (!entity || entity.trim() === '') {
        throw new BadRequestException('Entity parameter is required');
      }

      // Validate file type
      const allowedExtensions = ['.csv', '.xlsx', '.xls'];
      const fileExtension = file.originalname.toLowerCase().match(/\.[^.]+$/)?.[0];
      
      if (!fileExtension || !allowedExtensions.includes(fileExtension)) {
        throw new BadRequestException(
          `Invalid file type. Allowed types: ${allowedExtensions.join(', ')}`
        );
      }

      // Validate file size (e.g., max 10MB)
      const maxSizeBytes = 10 * 1024 * 1024; // 10MB
      if (file.size > maxSizeBytes) {
        throw new BadRequestException(
          `File size exceeds maximum allowed size of ${maxSizeBytes / (1024 * 1024)}MB`
        );
      }

      console.log(
        `[HTTP] Bulk upload request: entity=${entity}, file=${file.originalname}, size=${file.size} bytes`
      );

      // Call gRPC service
      const result = await this.insurerBulkUploadService.bulkUpload(entity, file);

      console.log(
        `[HTTP] Bulk upload response: success=${result.success}, ` +
        `inserted=${result.insertedCount}, failed=${result.failedCount}`
      );

      return result;

    } catch (error) {
      console.error('[HTTP] Bulk upload error:', error);

      // Handle known exceptions
      if (error instanceof BadRequestException) {
        throw error;
      }

      // Handle gRPC validation/business errors
      if (error?.message) {
        if (error.message.includes('Unsupported entity')) {
          throw new BadRequestException(error.message);
        }
        if (error.message.includes('validation failed')) {
          throw new BadRequestException(error.message);
        }
      }

      // Generic error
      throw new InternalServerErrorException(
        error?.message || 'Bulk upload processing failed'
      );
    }
  }
}