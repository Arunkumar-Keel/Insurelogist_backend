import {
  Controller,
  Post,
  UploadedFile,
  UseInterceptors,
  Body,
  HttpCode,
  HttpStatus,
  UseGuards,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiTags,
  ApiOperation,
  ApiConsumes,
  ApiBody,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { MediaService } from './media.service';
import { ResponseFactory, BaseResponse } from '@app/shared';
import { JwtTokenGuard } from '../../auth/guards/jwt-auth.guard';

@ApiTags('Common – Media & Uploads')
@ApiBearerAuth('access-token')
@UseGuards(JwtTokenGuard)
@Controller('common/media')
export class MediaController {
  constructor(private readonly mediaService: MediaService) {}

  @Post('upload')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Global File Upload',
    description:
      'Upload any file by specifying an entity type. ' +
      'Returns a storageKey that can be passed to workflow inputs (e.g. for KYC document submission to insurer APIs).',
  })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['file', 'entityType'],
      properties: {
        file: {
          type: 'string',
          format: 'binary',
          description: 'The file to upload (JPG, PNG, PDF, etc.)',
        },
        entityType: {
          type: 'string',
          description:
            'Logical entity type that determines the storage path.\n\n' +
            '| Value | Description |\n' +
            '|---|---|\n' +
            '| `lead_policy_doc` | Lead policy documents |\n' +
            '| `lead_quote_doc` | Lead quote documents |\n' +
            '| `lead_payment_proof` | Lead payment proof |\n' +
            '| `posp_kyc_doc` | POSP KYC documents |\n' +
            '| `insurer_kyc_doc` | **KYC documents for insurer API submission (e.g. Galaxy KYC upload)** |\n' +
            '| `general` | General purpose uploads |',
          enum: [
            'lead_policy_doc',
            'lead_quote_doc',
            'lead_payment_proof',
            'posp_kyc_doc',
            'insurer_kyc_doc',
            'general',
          ],
          example: 'insurer_kyc_doc',
        },
      },
    },
  })
  @UseInterceptors(FileInterceptor('file'))
  @ApiResponse({ status: 200, description: 'File uploaded successfully', type: BaseResponse })
  async uploadFile(
    @UploadedFile() file: Express.Multer.File,
    @Body('entityType') entityType: string,
  ): Promise<BaseResponse<any>> {
    if (!file) {
      return ResponseFactory.error('No file uploaded', [], HttpStatus.BAD_REQUEST);
    }
    if (!entityType) {
      return ResponseFactory.error('entityType is required', [], HttpStatus.BAD_REQUEST);
    }

    const result = await this.mediaService.uploadFile(file, entityType);
    return ResponseFactory.success(result, 'File uploaded successfully');
  }
}
